# Rows and shop follow-ups: spec

## Summary

A price check through `rows` and the `shop` skill returns the whole list with complete prices, now also for Galaxus and
idealo, and can say whether today's price is high or low for the past year.

## Problem

An agent that checks prices gets short or wrong lists without noticing. On 2027-01-01 `rows` returned no product at all
from a Galaxus page that showed 45 a few seconds later, and the full price was missing in all 36 idealo rows and 29 of 30
Geizhals rows. The `shop` skill knows two shops and only today's price, and its Geizhals address uses a parameter that
Geizhals now forbids.

## Goals

- G1 `rows` returns the list a person sees on the loaded page: complete, in one group, with whole words.
- G2 A price in a row is complete, or the row shows that something is missing.
- G3 The `shop` skill covers Galaxus and idealo, and says how a price moved over the past year.
- G4 The skill follows each shop's robots.txt as read on a named date.

## Non-goals

- Scrolling, and turning pages or clicking "Mehr anzeigen": scrolling added nothing on the two Galaxus pages tried.
- Recipes for eBay and Amazon: their robots.txt shuts out automated access or Claude agents by name.
- A new argument of `rows`: the five fixes work without one.
- Closing the address check completely: a host that changes its address between the lookup and the load still has a small
  window. A full fix needs a proxy in front of the browser.
- Storing prices over time: the timeline is the one Geizhals shows.

## Requirements

### P0

- **R1** `rows` reads a list that is filled in shortly after the page has loaded.
  - Given a page whose products appear about a second after it has loaded, when `rows` opens it, then the reply lists them.
  - Given a page that stops changing, when `rows` opens it, then it answers about 1.5 seconds after the last change of its
    elements or its text, and at least 2.5 seconds after the load.
  - Given a page that is still changing, or shows almost no text, after 8 seconds, when `rows` reads it, then it answers
    with what is there and says that the list may be incomplete.
  - Given a bot check that clears by itself within that time, when `rows` opens the page, then it reads the page behind it.
- **R2** A long row keeps its start and its end.
  - Given an item with more than 200 characters of text, when `rows` prints it, then the row has at most 200 characters:
    the start, " … " and the end, both cut between words, or inside a word when no space is within 40 characters.
  - Given an item with more than 400 characters, whose end `rows` does not read, when it is printed, then the row ends
    with "…".
- **R3** Items that carry an extra class stay in the list of their neighbours.
  - Given 10 normal and 4 promoted ads side by side that share a class, when `rows` reads the page, then it returns one
    group of 14, in the page's order.
  - Given neighbours of the same element where some have no class at all, when `rows` reads them, then they are one group.
  - Given the three captured pages, when `rows` reads them, then group 1 is still the 25 ads, 30 products and 43 tiles.
- **R4** The `shop` skill has a recipe for Galaxus and one for idealo.
  - Given a product type, when an agent follows a recipe, then it knows how to find the category address, what the groups
    are, what a row holds, and what the shop's robots.txt forbids.
  - Given a request for eBay or Amazon, when an agent reads the skill, then it finds why there is no recipe and that it
    should not open them.

### P1

- **R5** A word that bold or italic text splits stays one word.
  - Given `Mon<b>itor</b>`, when `rows` prints it, then it says "Monitor".
  - Given two neighbouring fields such as a title and a price in `span`s, a struck-out old price before the new one, or
    small raised cents, when `rows` prints them, then a space stays between them.
- **R6** On a page without links, `rows` returns the items and not the sections around them.
  - Given 6 sections of 50 cards each and no link, when `rows` reads the page, then group 1 has 50 cards.
  - Given 30 cards without links that each hold a list of 6 lines, when `rows` reads the page, then group 1 has the 30
    cards.
- **R7** `rows` refuses a public address that lands on a private one, also when the requested name answers differently
  later or can't be looked up.
  - Given a name that was public before the load, when the browser lands on a private address, then `rows` refuses the page
    whatever the name answers afterwards.
  - Given a name that can't be looked up, when the browser lands on a private address, then `rows` refuses the page.
  - Given a local or private address, or a development name that points to one, when it is asked for, then `rows` reads it.
  - Given a machine where only the proxy can look names up, when `rows` opens a public page, then it reads it as today.
- **R8** The `shop` skill says how a product's price moved.
  - Given a product on Geizhals, when an agent follows the recipe, then it can name the last price, the one-year low,
    median and high, and show the chart.

### P2

- **R9** The Geizhals recipe follows today's robots.txt.
  - Given the recipe's search address, when an agent builds it, then it holds no `promode=`, and filters still work.
  - Given the skill's rules, when an agent reads them, then they name what Geizhals forbids to everyone and what it
    forbids only to Anthropic's crawler, with the date they were read.
