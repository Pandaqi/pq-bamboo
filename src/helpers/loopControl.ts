// `skip 3` can sit inside an `if` (or a machine) whose block does not own the loop. The keyword
// bubbles up through the block results, but the number would be lost, so it is parked here until the
// loop reads it. Reset by the loop that consumes it.
export const loopControl = { skip: 0, output: null as any, halted: false };
