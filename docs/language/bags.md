# Bags

A bag is Bamboo's replacement for both arrays and dictionaries. It is a collection of values, each with a key. Keys are numbers by default, or names you give them.

## Creating one

```
bag games holds
    "Mario"
    "Pacman"
    favourite means "Rollercoaster Tycoon"
```

`bag NAME holds` starts a list, and every indented line after it is one element. Leave out `holds` to start with an empty bag: `bag games`.

- A plain value gets the next number as its key, starting at 0.
- `NAME means VALUE` gives that element a name instead.

Numbers and names can live in the same bag. Nothing stops you.

## Reading from one

Bamboo uses the possessive form, because that reads like English:

```
games's 0              > "Mario"
games's size           > 3
games's items          > the values
games's labels         > the keys
games's favourite      > "Rollercoaster Tycoon"
```

- `BAG's <key>` gives one element.
- `BAG's size` gives how many there are.
- `BAG's items` gives all the values.
- `BAG's labels` gives all the keys.

An unknown key gives an error message in the output (it does not crash the program). That is convenient while typing and annoying while debugging.

## Changing one

```
add "Tetris" to games
add (best means "Chess") to games
take 0 out of games
take best out of games
```

- `add VALUE to BAG` appends with the next number.
- `add (NAME means VALUE) to BAG` appends with a name.
- `take KEY out of BAG` removes that element.
- `take out of BAG` removes the last element.

There is no insert-in-the-middle and no sorting. Remove and re-add if the order matters.

## Looping over one

```
search games
    say bamboo value
```

`search` walks the elements with numbered keys. `bamboo value` is the current element, `bamboo iterator` its index.

For a bag with names, `search` does not give you the names. If you need those, loop over `games's labels` and look each one up, or turn it into a numbered bag first.

## When to use one

Bags are the only collection type, so they do the job of both arrays and dictionaries. In practice:

- A list of things: numbers only, `add` and `search`.
- A record with fields: names only, `NAME means VALUE`, and access with `'s`.
- Both at once: possible, and usually a sign you should use two bags.

## What is not there

No nested bags beyond what falls out of putting a bag in a bag, no destructuring, no map/filter/reduce. A bag is a small container, not a data structure to build a program around.
