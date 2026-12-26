import assert from "node:assert/strict";
import { MitsubishiChangeSet } from "./mitsubishiChangeset";
import { Controls, Controls08, GeneralStates, OperationMode } from "./types";

describe("MitsubishiChangeSet", () => {
	it("starts empty and preserves the reported state when setting a half-degree target", () => {
		const reported = new GeneralStates();
		reported.temperature = 20;
		const pending = new MitsubishiChangeSet(reported);
		assert.ok(pending.empty);

		pending.setTemperature(23.5);
		assert.equal(reported.temperature, 20);
		assert.equal(pending.desiredState.temperature, 23.5);
		assert.equal(pending.desiredState.coarseTemperature, 23);
		assert.equal(pending.changes, Controls.Temperature);
		assert.equal(pending.changes08, Controls08.NoControl);
		assert.ok(!pending.empty);
	});

	it("encodes automatic mode as 8 and preserves explicit mode values", () => {
		const pending = new MitsubishiChangeSet(new GeneralStates());
		pending.setOperationMode(OperationMode.AUTO);
		assert.equal(pending.desiredState.operationMode, 8);
		pending.setOperationMode(OperationMode.COOL);
		assert.equal(pending.desiredState.operationMode, OperationMode.COOL);
		assert.equal(pending.changes, Controls.OperationMode);
	});

	it("recognizes an extended command without general controls", () => {
		const pending = new MitsubishiChangeSet(new GeneralStates());
		pending.triggerBuzzer();
		assert.ok(!pending.empty);
		assert.equal(pending.changes, Controls.NoControl);
		assert.equal(pending.changes08, Controls08.Buzzer);
		assert.ok(pending.desiredState.triggerBuzzer);
	});

	it("merges only requested fields and lets newer commands override earlier ones", () => {
		const reported = new GeneralStates();
		const pending = new MitsubishiChangeSet(reported);
		pending.setPower(true);
		pending.setTemperature(21);
		pending.setPowerSaving(true);

		const newer = new MitsubishiChangeSet(reported);
		newer.setTemperature(24.5);
		newer.triggerBuzzer();
		pending.merge(newer);

		assert.ok(pending.desiredState.power);
		assert.equal(pending.desiredState.temperature, 24.5);
		assert.ok(pending.desiredState.powerSaving);
		assert.ok(pending.desiredState.triggerBuzzer);
		assert.equal(pending.changes, Controls.Power | Controls.Temperature);
		assert.equal(pending.changes08, Controls08.PowerSaving | Controls08.Buzzer);
	});
});
