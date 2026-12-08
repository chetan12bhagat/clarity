import assert from "node:assert/strict";
import test from "node:test";
import {
  AIHER_PAPER_TEMPLATES,
  canFacultyAdminEdit,
  isEngineeringProgramme,
  validateTemplateMarks,
} from "./aiher-data.ts";

test("faculty_admin cannot edit another faculty's content", () => {
  assert.equal(
    canFacultyAdminEdit({
      role: "faculty_admin",
      actorFacultyId: "fac-medicine",
      targetFacultyId: "fac-feat",
    }),
    false
  );
  assert.equal(
    canFacultyAdminEdit({
      role: "faculty_admin",
      actorFacultyId: "fac-medicine",
      targetFacultyId: "fac-medicine",
    }),
    true
  );
  assert.equal(
    canFacultyAdminEdit({
      role: "admin",
      actorFacultyId: null,
      targetFacultyId: "fac-feat",
    }),
    true
  );
});

test("MBBS 100-mark medical paper validates against its template", () => {
  const mbbsTemplate = AIHER_PAPER_TEMPLATES.find((t) => t.id === "tpl-mbbs-100");
  assert.ok(mbbsTemplate);
  // Section A (10 + 20 + 15 = 45) + Section B (10 + 20 + 15 = 55) -> wait: 2*10 + 8*5 + 10*3 = 20 + 40 + 30 = 90; +10 = 100
  const valid = validateTemplateMarks(mbbsTemplate, [20, 40, 40]);
  assert.equal(valid.valid, true);
  assert.equal(valid.total, 100);

  const invalid = validateTemplateMarks(mbbsTemplate, [20, 40, 10]);
  assert.equal(invalid.valid, false);
});

test("Code nav link is shown for engineering and hidden for medical programmes", () => {
  assert.equal(isEngineeringProgramme("prog-btech"), true);
  assert.equal(isEngineeringProgramme("prog-mbbs"), false);
});
