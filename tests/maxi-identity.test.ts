import { describe, expect, it, beforeEach } from "vitest";
import { Cl } from "@stacks/transactions";

declare const simnet: any;

describe("MaxiIdentity Contract - Comprehensive Tests", () => {
  const accounts = simnet.getAccounts();
  const deployer = accounts.get("deployer")!;
  const admin = accounts.get("wallet_1")!;
  const user1 = accounts.get("wallet_2")!;
  const user2 = accounts.get("wallet_3")!;
  const randomUser = accounts.get("wallet_4")!;

  const validName = "john-doe-123";
  const validName2 = "jane-doe-456";
  const invalidNameShort = "ab";
  const invalidNameStartHyphen = "-john";
  const invalidNameEndHyphen = "john-";
  const invalidNameUppercase = "JohnDoe";
  const invalidNameSpecialChars = "john@doe";
  const maxLengthName = "a".repeat(64);
  const tooLongName = "a".repeat(65);

  const oneYear = 31536000; // seconds in a year
  const twoYears = 63072000;
  const threeYears = 94608000;
  const fiveYears = 157680000;
  const sixYears = 189216000;

  const baseFee = 10000000; // 0.1 STX

  beforeEach(() => {
    // Reset state
    simnet.setDataVar("maxi-identity", "base-fee", Cl.uint(baseFee));
    simnet.setDataVar("maxi-identity", "min-validity-period", Cl.uint(oneYear));
    simnet.setDataVar("maxi-identity", "max-validity-period", Cl.uint(fiveYears));
  });

  describe("Name Validation", () => {
    it("should validate correct lowercase names", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(validName)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(true));
    });

    it("should reject names shorter than 3 characters", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(invalidNameShort)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(false));
    });

    it("should reject names starting with hyphen", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(invalidNameStartHyphen)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(false));
    });

    it("should reject names ending with hyphen", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(invalidNameEndHyphen)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(false));
    });

    it("should reject names with uppercase letters", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(invalidNameUppercase)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(false));
    });

    it("should reject names with special characters", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(invalidNameSpecialChars)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(false));
    });

    it("should accept names up to 64 characters", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(maxLengthName)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(true));
    });

    it("should reject names longer than 64 characters", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(tooLongName)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(false));
    });

    it("should validate hyphen in middle of name", () => {
      const hyphenName = "abc-123-def";
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(hyphenName)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(true));
    });

    it("should validate numbers in name", () => {
      const numberName = "abc123def456";
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "is-valid-name",
        [Cl.stringAscii(numberName)],
        deployer
      );

      expect(result.result).toBe(Cl.bool(true));
    });
  });

  describe("Character Validation Helpers", () => {
    it("should identify lowercase letters correctly", () => {
      const testLetters = ["a", "m", "z", "A", "M", "Z", "1", "-", "@"];
      const expected = [true, true, true, false, false, false, false, false, false];

      testLetters.forEach((char, index) => {
        const result = simnet.callReadOnlyFn(
          "maxi-identity",
          "is-lowercase-letter",
          [Cl.stringAscii(char)],
          deployer
        );
        expect(result.result).toBe(Cl.bool(expected[index]));
      });
    });

    it("should identify numbers correctly", () => {
      const testChars = ["0", "5", "9", "a", "-", "@"];
      const expected = [true, true, true, false, false, false];

      testChars.forEach((char, index) => {
        const result = simnet.callReadOnlyFn(
          "maxi-identity",
          "is-number",
          [Cl.stringAscii(char)],
          deployer
        );
        expect(result.result).toBe(Cl.bool(expected[index]));
      });
    });

    it("should identify valid characters correctly", () => {
      const testChars = ["a", "z", "0", "9", "-", "A", "@", "_"];
      const expected = [true, true, true, true, true, false, false, false];

      testChars.forEach((char, index) => {
        const result = simnet.callReadOnlyFn(
          "maxi-identity",
          "is-valid-character",
          [Cl.stringAscii(char)],
          deployer
        );
        expect(result.result).toBe(Cl.bool(expected[index]));
      });
    });
  });

  describe("Name Registration", () => {
    it("should register a valid name for 1 year", () => {
      const cost = baseFee; // 1 year = base fee

      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));

      // Check STX transfer
      expect(result.events[0].event).toBe("stx_transfer_event");
      expect(result.events[0].data.amount).toBe(cost.toString());
      expect(result.events[0].data.sender).toBe(user1);

      // Verify registration data
      const nameInfo = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii(validName)],
        deployer
      );

      const currentTime = simnet.getDataVar("maxi-identity", "current-time") || 0;
      
      expect(nameInfo.result).toBeOk(
        Cl.tuple({
          holder: Cl.principal(user1),
          validity: Cl.uint(currentTime + oneYear),
          "listing-amount": Cl.uint(0)
        })
      );
    });

    it("should register a valid name for 3 years", () => {
      const cost = baseFee * 3; // 3 years = 3x base fee

      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(threeYears)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));
      expect(result.events[0].data.amount).toBe(cost.toString());
    });

    it("should register a valid name for 5 years", () => {
      const cost = baseFee * 5; // 5 years = 5x base fee

      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(fiveYears)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));
      expect(result.events[0].data.amount).toBe(cost.toString());
    });

    it("should reject registration of invalid name format", () => {
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(invalidNameUppercase), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeErr(Cl.uint(103)); // ERR-INVALID-NAME
    });

    it("should reject registration with period below minimum", () => {
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear - 1)],
        user1
      );

      expect(result.result).toBeErr(Cl.uint(103)); // ERR-INVALID-NAME
    });

    it("should reject registration with period above maximum", () => {
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(fiveYears + 1)],
        user1
      );

      expect(result.result).toBeErr(Cl.uint(103)); // ERR-INVALID-NAME
    });

    it("should reject registration of already registered name", () => {
      // Register first time
      simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );

      // Try to register again
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user2
      );

      expect(result.result).toBeErr(Cl.uint(101)); // ERR-NAME-UNAVAILABLE
    });

    it("should reject registration with insufficient STX balance", () => {
      const poorUser = accounts.get("wallet_9")!;
      
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        poorUser
      );

      expect(result.result).toBeErr(Cl.uint(1)); // Runtime error from stx-transfer
    });
  });

  describe("Name Extension", () => {
    beforeEach(() => {
      simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );
    });

    it("should allow holder to extend validity", () => {
      const cost = baseFee * 2; // 2 years extension

      const result = simnet.callPublicFn(
        "maxi-identity",
        "extend-validity",
        [Cl.stringAscii(validName), Cl.uint(twoYears)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));

      // Check STX transfer
      expect(result.events[0].event).toBe("stx_transfer_event");
      expect(result.events[0].data.amount).toBe(cost.toString());
      expect(result.events[0].data.sender).toBe(user1);

      // Verify extended validity
      const nameInfo = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii(validName)],
        deployer
      );

      const currentTime = simnet.getDataVar("maxi-identity", "current-time") || 0;
      expect(nameInfo.result).toBeOk(
        Cl.tuple({
          holder: Cl.principal(user1),
          validity: Cl.uint(currentTime + oneYear + twoYears),
          "listing-amount": Cl.uint(0)
        })
      );
    });

    it("should prevent non-holder from extending validity", () => {
      const result = simnet.callPublicFn(
        "maxi-identity",
        "extend-validity",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user2
      );

      expect(result.result).toBeErr(Cl.uint(100)); // ERR-UNAUTHORIZED
    });

    it("should prevent extending non-existent name", () => {
      const result = simnet.callPublicFn(
        "maxi-identity",
        "extend-validity",
        [Cl.stringAscii("non-existent-name"), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeErr(Cl.uint(102)); // ERR-NAME-NOT-FOUND
    });

    it("should prevent extending with invalid name format", () => {
      const result = simnet.callPublicFn(
        "maxi-identity",
        "extend-validity",
        [Cl.stringAscii(invalidNameUppercase), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeErr(Cl.uint(103)); // ERR-INVALID-NAME
    });

    it("should allow multiple extensions over time", () => {
      // First extension
      simnet.callPublicFn(
        "maxi-identity",
        "extend-validity",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );

      // Second extension
      const result = simnet.callPublicFn(
        "maxi-identity",
        "extend-validity",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));

      const nameInfo = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii(validName)],
        deployer
      );

      const currentTime = simnet.getDataVar("maxi-identity", "current-time") || 0;
      expect(nameInfo.result).toBeOk(
        Cl.tuple({
          holder: Cl.principal(user1),
          validity: Cl.uint(currentTime + oneYear * 3), // original 1 + 2 extensions
          "listing-amount": Cl.uint(0)
        })
      );
    });
  });

  describe("Get Name Info", () => {
    beforeEach(() => {
      simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );
    });

    it("should return correct name info for registered name", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii(validName)],
        deployer
      );

      const currentTime = simnet.getDataVar("maxi-identity", "current-time") || 0;
      
      expect(result.result).toBeOk(
        Cl.tuple({
          holder: Cl.principal(user1),
          validity: Cl.uint(currentTime + oneYear),
          "listing-amount": Cl.uint(0)
        })
      );
    });

    it("should return error for non-existent name", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii("non-existent-name")],
        deployer
      );

      expect(result.result).toBeErr(Cl.uint(102)); // ERR-NAME-NOT-FOUND
    });

    it("should return error for invalid name format", () => {
      const result = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii(invalidNameUppercase)],
        deployer
      );

      expect(result.result).toBeErr(Cl.uint(103)); // ERR-INVALID-NAME
    });
  });

  describe("Multiple Name Registrations", () => {
    it("should allow same user to register multiple names", () => {
      // First name
      simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );

      // Second name
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName2), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));

      const nameInfo2 = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii(validName2)],
        deployer
      );

      const currentTime = simnet.getDataVar("maxi-identity", "current-time") || 0;
      expect(nameInfo2.result).toBeOk(
        Cl.tuple({
          holder: Cl.principal(user1),
          validity: Cl.uint(currentTime + oneYear),
          "listing-amount": Cl.uint(0)
        })
      );
    });

    it("should allow different users to register different names", () => {
      // User1 registers name1
      simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );

      // User2 registers name2
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName2), Cl.uint(oneYear)],
        user2
      );

      expect(result.result).toBeOk(Cl.bool(true));

      const nameInfo2 = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii(validName2)],
        deployer
      );

      expect(nameInfo2.result).toBeOk(
        Cl.tuple({
          holder: Cl.principal(user2),
          validity: expect.anything(),
          "listing-amount": Cl.uint(0)
        })
      );
    });
  });

  describe("Edge Cases", () => {
    it("should handle names with maximum length of 64 characters", () => {
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(maxLengthName), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));
    });

    it("should handle names with hyphens at valid positions", () => {
      const hyphenName = "abc-def-ghi-jkl-mno-pqr";
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(hyphenName), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));
    });

    it("should handle names with numbers throughout", () => {
      const numberName = "a1b2c3d4e5f6g7h8i9j0";
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(numberName), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));
    });

    it("should handle registration exactly at max validity period", () => {
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(fiveYears)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));
    });

    it("should handle registration exactly at min validity period", () => {
      const result = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );

      expect(result.result).toBeOk(Cl.bool(true));
    });
  });

  describe("Error Conditions", () => {
    it("should validate all error codes", () => {
      // ERR-UNAUTHORIZED (100)
      simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );

      const result1 = simnet.callPublicFn(
        "maxi-identity",
        "extend-validity",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user2
      );
      expect(result1.result).toBeErr(Cl.uint(100));

      // ERR-NAME-UNAVAILABLE (101)
      const result2 = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user2
      );
      expect(result2.result).toBeErr(Cl.uint(101));

      // ERR-NAME-NOT-FOUND (102)
      const result3 = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii("non-existent")],
        deployer
      );
      expect(result3.result).toBeErr(Cl.uint(102));

      // ERR-INVALID-NAME (103)
      const result4 = simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(invalidNameUppercase), Cl.uint(oneYear)],
        user1
      );
      expect(result4.result).toBeErr(Cl.uint(103));
    });
  });

  describe("Complex Scenarios", () => {
    it("should handle registration, extension, and query flow", () => {
      // Register name
      simnet.callPublicFn(
        "maxi-identity",
        "register-name",
        [Cl.stringAscii(validName), Cl.uint(oneYear)],
        user1
      );

      // Advance time (simulate by setting current-time if possible)
      // Note: In a real test, you might need to manipulate block height

      // Extend validity
      const extendResult = simnet.callPublicFn(
        "maxi-identity",
        "extend-validity",
        [Cl.stringAscii(validName), Cl.uint(twoYears)],
        user1
      );
      expect(extendResult.result).toBeOk(Cl.bool(true));

      // Query name info
      const nameInfo = simnet.callReadOnlyFn(
        "maxi-identity",
        "get-name-info",
        [Cl.stringAscii(validName)],
        deployer
      );

      const currentTime = simnet.getDataVar("maxi-identity", "current-time") || 0;
      expect(nameInfo.result).toBeOk(
        Cl.tuple({
          holder: Cl.principal(user1),
          validity: Cl.uint(currentTime + oneYear + twoYears),
          "listing-amount": Cl.uint(0)
        })
      );
    });

    it("should handle concurrent registrations by multiple users", () => {
      const names = ["user1-name", "user2-name", "user3-name"];
      const users = [user1, user2, randomUser];

      names.forEach((name, index) => {
        const result = simnet.callPublicFn(
          "maxi-identity",
          "register-name",
          [Cl.stringAscii(name), Cl.uint(oneYear)],
          users[index]
        );
        expect(result.result).toBeOk(Cl.bool(true));
      });

      // Verify each registration
      names.forEach((name, index) => {
        const nameInfo = simnet.callReadOnlyFn(
          "maxi-identity",
          "get-name-info",
          [Cl.stringAscii(name)],
          deployer
        );
        expect(nameInfo.result).toBeOk(
          Cl.tuple({
            holder: Cl.principal(users[index]),
            validity: expect.anything(),
            "listing-amount": Cl.uint(0)
          })
        );
      });
    });

    it("should prevent extension after name expires (if time tracking existed)", () => {
      // Note: This would require time manipulation which may not be possible
      // in the test environment. This is a placeholder for future enhancement.
    });
  });
});
