# Values and variables

## Three types

Booleans, numbers and strings. That is the whole list.

```
true
false
3.14
"this is a string"
```

Strings go between double quotes. A double quote is the only character that cannot appear inside one, because there is no escape syntax.

## Calculating

| Operation | Symbol | Word |
| --- | --- | --- |
| Addition | `+` | `plus` |
| Subtraction | `-` | `minus` |
| Multiplication | `*` | `times` |
| Division | `/` | `divide` |
| Modulo | `%` | `mod` |
| Exponentiation | `^` | `exp` |

Every operator has a word, so a program can be read out loud. `5 times 3` and `5 * 3` are the same thing.

Group with brackets when the order matters:

```
say (2 + 3) * 4
```

## Comments and output

A comment starts with `comment` or `>`, must be on its own line, and runs to the end of that line.

```
> this line does nothing
say "but this one does"
```

`say` prints something. You can give it any expression.

The output colours each value by its type, so `say "Score: " + 5` shows the text and the number differently. Those colours are added when the output is displayed: the value itself is always plain text.

## Variables

```
now score means 0
change score by 10
say score
```

- `now NAME means VALUE` creates or overwrites a variable.
- `change NAME by VALUE` adds to a number (or glues text onto a string). `update NAME by VALUE` is the same thing.
- `delete NAME` removes it again.

Because everyone writes this differently, these do exactly the same thing as `now NAME means VALUE`:

```
put 0 into score
set score to 0
make score 0
```

Names can use letters, numbers and underscores, and cannot start with a number.

`now` always sets the variable; if it already existed, the old value is gone. `change` needs the variable to exist.

## Converting and rounding

These take a value and return another.

```
number "42"        > 42
string 42          > "42"
round 3.7          > 4
floor 3.7          > 3
ceiling 3.2        > 4
abs (0 - 5)        > 5
```

## Working with strings

Strings are immutable. Anything that changes them returns a new string.

```
"hello"'s size              > 5
"hello"'s 1                 > "e"
"hello"'s "ll"              > 2
uppercase "hello"           > "HELLO"
lowercase "HELLO"           > "hello"
replace "l" with "L" in "hello"
select 1 to 3 from "hello"  > "el"
```

`STRING's <number>` gives the character at that index, starting at 0. `STRING's <text>` gives the index of the first occurrence, or -1.

## Bamboo's own values

Some values are provided by the environment. They need the `bamboo` prefix because they take no input.

```
say bamboo random     > a number between 0 and 1
say bamboo time       > a bag with year, month, day, hours, minutes, seconds, milliseconds
```

## Everything is an expression

Every line produces a value, and the last value of a block is the result of that block. That is why a `say` can contain a whole computation, and why the editor can show you the final result of a program.

```
say 2 + 2
```

The program's final result is `4`. The editor shows it because that is just the last value.
