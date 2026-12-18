import { article, countNoun, fixCountNouns } from "../lib/grammar.ts";

const errors: string[] = [];
if (article("OL") !== "an") errors.push("OL should take an");
if (article("OT") !== "an") errors.push("OT should take an");
if (article("OLB") !== "an") errors.push("OLB should take an");
if (article("QB") !== "a") errors.push("QB should take a");
if (article("WR") !== "a") errors.push("WR should take a");
if (article("RB") !== "an") errors.push("RB should take an");
if (countNoun(1, "season") !== "1 season") errors.push("1 season");
if (countNoun(2, "season") !== "2 seasons") errors.push("2 seasons");
if (countNoun(1, "tackle") !== "1 tackle") errors.push("1 tackle");
if (countNoun(1, "snap") !== "1 snap") errors.push("1 snap");
if (countNoun(5, "stored game") !== "5 stored games") errors.push("5 stored games");
if (fixCountNouns("1 tackles, 1 snaps") !== "1 tackle, 1 snap") errors.push("fixCountNouns");
if (fixCountNouns("1 punts, 1 returns") !== "1 punt, 1 return") errors.push("fixCountNouns punts");
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log("ok: grammar helpers");
