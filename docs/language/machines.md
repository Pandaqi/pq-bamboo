# Machines

A machine is Bamboo's word for a function. I picked it because a machine is a good picture of one: you give it something, it does the same thing every time, and something comes out.

## Defining one

```
machine adder wants a and b
    a + b
```

- `machine` starts the definition.
- The name follows the same rules as a variable name.
- `wants` introduces the parameters, separated by `and`.
- The indented block is the body.

The last value of the body is the result. There is no `return` keyword to remember.

`output` returns a value immediately:

```
machine double wants x
    output x * 2
```

You can also write `output` on its own: then the last value of the body is the result, and the machine stops right there.

`unplug` stops the machine and returns whatever the last value was. That is the closest thing to an early exit.

## Calling

| Call | Syntax |
| --- | --- |
| No parameters | `use NAME` |
| With parameters | `give PARAM and PARAM to NAME` |

A call is an expression, so it goes wherever a value goes. Brackets help when it sits inside a larger expression:

```
say "Result: " + (give 2 and 2 to adder)
now total means (give 10 and 5 to adder)
```

```
machine greet wants name
    "hello " + name

say use greet
```

`use` is for machines without parameters. `give ... to` is for machines with them; using the wrong one is the most common mistake, and the parser will tell you which one it expected.

## Values, not references

Parameters are values. Passing a variable gives the machine that value; the machine cannot reach back and change the caller's variable. That is true for numbers, strings and bags alike.

## Recursion and calling other machines

A machine can call another machine, and it can call itself:

```
machine fact wants n
    if n below 2
        output 1
    n * (give n - 1 to fact)
```

Every call gets its own parameters, so recursive calls do not overwrite each other's values.

There is no tail-call optimization. Recursion deeper than `Config.maxCallDepth` (200) stops with an error instead of overflowing the browser's stack.

## Naming

Machine names and variable names share one namespace. You cannot have a machine and a variable with the same name. If a call does nothing and you expected it to, check for that clash first.
