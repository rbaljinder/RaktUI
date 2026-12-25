# Languages

An app speaks one language at a time, and can change it while it runs. The library's own words, from "Copy" to "Showing 1–5 of 7",
come in Arabic, German, Spanish, French, Hindi, Punjabi and Japanese beside English. In Bloodpanel, `languages/languages` shows a form and a
table in each of them, and the toolbar puts every other story into it too.

The translations were made by a model. Nobody who speaks the languages from birth has read them through yet: corrections are welcome.

## Speak another language

```rust
// In `on`, when somebody chooses German.
t.ask_tongue("de", ["words/de.json"])
```

From the next frame on everything on the screen is said in German. `raktui.run` and the page of a browser app see to it, and in a
browser the words are fetched first. The list names your app's own files, from its assets folder; leave it out and only the library
changes. To start in a language, ask for it before the first frame.

## Your app's messages

Write them in English where they are drawn, and have the theme say them:

```rust
raktui.button(mut v, t, "book", t.say("Book my visit"), raktui.ButtonSpec { variant: .Primary }, .Book)
raktui.words(mut v, t, "who", t.say_of("Booked by {name}", [("name", donor.name)]), raktui.WordsSpec {})
raktui.words(mut v, t, "left", t.count("{n} chair free", "{n} chairs free", free), raktui.WordsSpec {})
```

`words/de.json` has the rest, by the English:

```json
{
  "Book my visit": "Termin buchen",
  "Booked by {name}": "Gebucht von {name}",
  "{n} chairs free": ["{n} Platz frei", "{n} Plätze frei"]
}
```

A message without a translation is said in English. A whole sentence is one message: what stands in its gaps can move to where the
language wants it. Never join half sentences.

A message with a number in it has as many forms as the language does: one in Japanese, two in German, three in Polish, six in Arabic,
in the order of `Tongue.forms`.

Names of people and things, and whatever else is data, are not looked up. Say so yourself where a value has a translation:
`t.say(stage.said())`.

## Dates, numbers and order

| | English | German | Hindi |
|---|---|---|---|
| `t.tongue.number("1234567.5")` | 1,234,567.5 | 1.234.567,5 | 12,34,567.5 |
| `t.tongue.money(1284.5, "€")` | €1,284.50 | 1.284,50 € | €1,284.50 |
| `t.tongue.percent(0.125)` | 12.5% | 12,5 % | 12.5% |
| `t.tongue.date(2026, 5, 28)` | May 28, 2026 | 28. Mai 2026 | 28 मई 2026 |
| `t.tongue.clock(570)` | 9:30 AM | 09:30 | 9:30 AM |

The library's fields and pickers do the same by themselves. A number field takes a comma for the point where people write one, a date
field has its day first, and the week begins on a Monday where it does. What your app gets stays plain: `1250.5`, `2026-05-28`.

Charts and sliders follow too, as long as they write their figures the library's own way. What a `format` of your app says is left alone.

A table sorts names with accents beside those without, and Swedish's å, ä and ö after z. For lists of your own there is
`t.tongue.sort_key(name)`.

## A language the library does not have

Copy `assets/words/de.json` to a file named after your language's code, such as `it.json`, and translate the right side.
`assets/words/en.txt` lists every message, and

```sh
python3 tools/words.py it
```

says which are missing, which nothing says any more, and which lost a gap or a form. `@name`, `@months`, `@months short`, `@weekdays`
and `@weekdays short` are the names of the language, the months and the days.

## Names in the look's own letters

A name is all of one face: Polish, Czech, Hungarian, Romanian, Turkish and Vietnamese in every look but the two of pixels, which lack
some, Russian and Ukrainian in several, Greek in Inter and Manrope. Where a family was never drawn with accents such as these,
`tools/more.py` puts the letters together from its own. What it has nothing for comes from the nearest font the computer has. `languages/names` in Bloodpanel shows twelve languages in the look you choose.

There is nothing to do for it. The letters are one small file for each weight, in `assets/fonts/more`, and a browser fetches it once
such a letter is on the page.

## Read from the right

In Arabic, Hebrew, Persian and Urdu the page is turned over: `t.ask_tongue("ar", …)` is all it takes. Columns begin at the right, a
drawer comes in from the left, arrows and chevrons point the other way, a slider fills from the right, and the Left and Right keys go
where they point. You go on writing your page from left to right: `left` in a `Box` is the side a line begins at, and what a press or a
drag tells you is counted from there.

Some things run one way in every language, and the library leaves them: code, the plot of a chart, the digits of a time, a
colour's field. For one of your own, give its box the style `raktui.upright(mut v)`:

```rust
let sides = raktui.upright(mut v)
v.row("plan", ui.Box { style: sides }) { v => room_plan(mut v) }
```

An icon that points somewhere, such as `ARROW_RIGHT` or `CARET_LEFT`, is turned by `raktui.icon`; a picture is not.
`v.is_read_from_right()` tells you which page you are on, false inside such a box.

A message may mix both ways of writing. Give a name its own gap, and it stands where the sentence wants it.

## Not there yet

- Arabic words inside a page that is read from the left are drawn right, but a paragraph of several looks (`raktui.rich`) puts its
  pieces in the page's order.
- Bloodpanel speaks along with what it shows, but stays laid out from the left in Arabic, and the names of its stories and what is said about
  them are English.
