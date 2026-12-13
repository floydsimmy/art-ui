#!/usr/bin/env node
import { grammar } from "./concepts.mjs";
import { exploration } from "./exploration.mjs";
import { readFileSync } from "node:fs";
import { createDesignStudio, designAgents } from "./studio.mjs";
import { installDesignAgents } from "./install.mjs";

const [command, id, desktop, mobile] = process.argv.slice(2);
let studio;
try {
  if (command === "install") {
    console.log(JSON.stringify(installDesignAgents(process.cwd())));
  } else if (["brief", "history", "check", "record", "claim", "feedback"].includes(command)) {
    studio = createDesignStudio();
    let result;
    switch (command) {
      case "brief":
        result = {
          agents: designAgents,
          exploration: exploration(),
          grammar,
          history: studio.history().slice(0, 12),
        };
        break;
      case "history":
        result = studio.history();
        break;
      case "check": {
        const conflicts = studio.check(JSON.parse(readFileSync(0, "utf8")).concepts);
        if (conflicts.length) process.exitCode = 1;
        result = { conflicts };
        break;
      }
      case "record":
        result = studio.record(JSON.parse(readFileSync(0, "utf8")));
        if (process.env.ART_UI_REGISTRY_URL || process.env.ART_UI_REGISTRY_TOKEN)
          await studio.preflight(result.id);
        break;
      case "claim":
        if (!id || !desktop || !mobile) throw new Error("Supply draft ID, desktop PNG and mobile PNG paths");
        result = await studio.claim(id, { desktop: readFileSync(desktop), mobile: readFileSync(mobile) });
        break;
      case "feedback":
        studio.feedback(id, readFileSync(0, "utf8"));
        result = { id, updated: true };
    }
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(
      "art-ui-design install | brief | history | check < proposals.json | record < review.json | feedback ID < note.txt | claim ID desktop.png mobile.png",
    );
    if (command && command !== "--help") process.exitCode = 1;
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  studio?.close();
}
