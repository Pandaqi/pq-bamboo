# Conditions and loops

## Comparing

| Comparison | Symbol | Word |
| --- | --- | --- |
| Equal | `=` | `is` |
| Not equal | `!` | `not` |
| Greater | `>` | `above` |
| Less | `<` | `below` |

Note the single equals sign. Double equals is a classic beginner trap, so Bamboo does not have it.

```
say 5 is 5        > true
say 3 above 2     > true
say not 1 is 2    > true
```

## Combining

```
both (5 is 5) and (3 above 2)      > true
either (5 is 5) or (1 above 2)     > true
```

`both ... and ...` and `either ... or ...` take the place of `&&` and `||`. The words are part of the point: you read the condition as a sentence.

## If

```
if both (5 is 5) and (3 above 2)
    say "YES!"
```

The indented block runs when the condition is true. Indentation is the only way to mark a block; there are no braces or `end` keywords. Four spaces or a tab both work, as long as you are consistent within a block.

There is no `else`. Use a second `if` with the opposite condition, which is clearer anyway:

```
if score above 10
    say "you win"

if score below 10
    say "keep going"
```

## Loops

`repeat` on its own loops forever. That sounds useless, and it is, until you add `stop` or `skip` inside:

```
repeat
    say "again"
    stop
```

- `stop` leaves the loop.
- `skip` jumps to the next iteration.
- `skip 3` jumps ahead three iterations at once.

Both belong to the closest loop. A machine has its own body: a `stop` or `skip` inside a machine without a loop simply ends that machine and never reaches the loop that called it. Outside any loop at all, they end the program.

`repeat X times` is the useful form:

```
repeat 3 times
    say "hello"
```

The counter is available as `bamboo iterator`, starting at 0:

```
repeat 3 times
    say bamboo iterator
```

`repeat A to B` walks through the numbers themselves, including both ends:

```
repeat 1 to 3
    say bamboo value
```

That prints `1`, `2`, `3`. `bamboo iterator` still counts from 0 in this form.

## Looping over a bag

`search` walks every element of a bag with numbered keys:

```
bag colours holds
    "red"
    "green"
    "blue"

search colours
    say bamboo value
```

Inside the loop, `bamboo value` is the current element and `bamboo iterator` its index.

`search` on a bag with named keys does nothing useful; those are not the keys it walks.

## How many times can it loop?

A bare `repeat` has no count to stop it, so it runs until `stop` or until `Config.defaultLoopCount` (20) iterations. That is deliberately small: an accidental infinite loop is a survivable mistake in a teaching language, and the page stays responsive.

A loop with a count is not cut off at 20. `repeat 30 times` really runs 30 times. There is still a safety ceiling, `Config.maxLoopCount` (100000), so a runaway program gives up instead of freezing the tab.
