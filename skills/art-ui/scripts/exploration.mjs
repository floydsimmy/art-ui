import { randomInt } from "node:crypto";

// Vary the question, never the styling or the user's requirements.
const evidence = [
  "Which two details have to be understood together even though they normally appear far apart?",
  "Which small irregularity in this particular material changes how a person reads the whole?",
  "What does an experienced operator notice before a beginner does?",
  "What disappears or becomes possible immediately after the first action?",
  "Which word, edge, pause or omission carries the most meaning here?",
  "Where would uncertainty make the user hesitate?",
  "Which part of the material has a distinctive visual or spoken rhythm?",
  "What does the user have to remember while moving between states?",
  "What would a person physically move, mark or point to when doing this without software?",
  "Which real exception would make a conventional solution break down?",
];
const tests = [
  "Let the answer determine how the space is divided. Remove one conventional region entirely.",
  "Design the moment of recovery first and work backwards to the opening.",
  "Use an action on the material itself to teach the relationship without explanatory prose.",
  "Make the difference visible before anyone reads a heading. Keep an equivalent text alternative.",
  "Start at phone width. Find a different use for the extra space at desktop width.",
  "Find an unexpected change of scale that makes the relationship easier to understand.",
  "Build the first interaction around a single deliberate gesture with an equivalent key action.",
  "Let the user's next decision determine what stays fixed while everything around it changes.",
];
export function exploration() {
  return evidence[randomInt(evidence.length)] + " " + tests[randomInt(tests.length)];
}
