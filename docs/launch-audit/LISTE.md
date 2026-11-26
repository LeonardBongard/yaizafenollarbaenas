# Launch-Liste

44 Punkte. Bilder dazu: `docs/launch-audit/index.html`.

## New functions: what the site can do now

| Nr. | Dringlichkeit | Stand | Punkt | Was zu tun ist |
| --- | --- | --- | --- | --- |
| F01 | Should | Patched | Hörbeispiele play | Her recordings: drop the file in, name it in content/lieder.json. |
| F02 | Blocker | Patched | People can actually reach her: a contact form | Optional: a form service (S02) removes the last step for the visitor. |
| F03 | Should | Patched | „Adresse kopieren“ next to the mail address | One tap copies the address and says „Kopiert“. Next to it: „Nachricht schreiben“ leads to the form. |
| F04 | Blocker | Patched | Dates can change: moved, cancelled, sold out | All dates live in one data file (content/termine.json). A small tool adds, moves and cancels them and refuses invalid data (it rejected 30 February in the test). The page shows „Verlegt vom …“, „Abgesagt“, „Ausverkauft“; search engines get the same status. AGENTS.md tells a future agent the rules. |
| F05 | Should | Patched | Dates go into the visitor’s calendar | Every date has „In den Kalender“ (a calendar file with the right German time). A new Termine page offers the whole list to subscribe to: when a date moves, subscribed calendars follow. Past dates collect there under „Bisher“ instead of vanishing. |
| F06 | Should | Prepared | Visits and actions are counted | A counter to send to (S01). Off until its address is set. |
| F07 | Should | Patched | A test that uses the functions like a visitor | 26 checks: press play and measure that sound runs, send the form and read what arrived, copy the address and read the clipboard, download a calendar file, add, move and cancel a date, try to save nonsense. Part of `npm test`. |

## Switches only you can flip

| Nr. | Dringlichkeit | Stand | Punkt | Was zu tun ist |
| --- | --- | --- | --- | --- |
| S01 | Should | Needs Leonard | Where do the counts go? | The sign-up is yours to do; I may not create accounts. |
| S02 | Nice | Needs Leonard | Who turns a form into a mail to Yaiza? | Your OK to send the test message that triggers her confirmation mail. |
| S03 | Blocker | Needs Leonard | Switch publishing on | Your OK to push, and one click in the repository settings. |
| L06 | Should | Needs Leonard | Only tested in one browser engine, and never on a real phone | Install the Safari and Firefox test engines (a 300 MB download, your OK) and look at it once on an iPhone and an Android phone. |

## Fixed along the way: before and after

| Nr. | Dringlichkeit | Stand | Punkt | Was zu tun ist |
| --- | --- | --- | --- | --- |
| P13 | Should | Patched | Past dates never disappeared | Hidden now always wins. The check counts what a visitor can actually see. |
| P02 | Should | Patched | No proof on the start page | A strip with one press quote and her three awards, both in her own words, with links to Presse and Über mich. |
| P03 | Should | Patched | „Presse“ was missing from the menu | „Presse“ is a menu item again and jumps to the reports. |
| P04 | Should | Patched | Parents had to scroll past eight photos to find the contact | „Kontakt aufnehmen“ directly under the courses. The mail opens with the subject „Anfrage Unterricht“. |
| P05 | Nice | Patched | Eight flute photos left a hole in the grid | Four columns on wide screens: 4 + 4. |
| P06 | Nice | Patched | The link to the Ferienworkshop landed at the top of another page | The link jumps to the card and frames it. |
| P07 | Nice | Patched | A press link started an 8.6 MB download without warning | The link opens the PDF on page 7 and says how big it is. |
| P08 | Nice | Patched | Smallest phones: name and menu fell apart, the title broke in two | Tighter header and a slightly smaller title below 350 px. 320 px is now part of the automatic browser check. |
| P10 | Nice | Patched | Enquiries arrived without a subject | Each page sets a subject: „Anfrage Unterricht“, „Anfrage Konzert oder Workshop“ and so on. |
| P11 | Nice | Patched | No icon for home screens and older browsers | PNG icons in four sizes and a web manifest, generated with the photos. |
| P12 | Should | Patched | Nothing stopped an unfinished site from going online | A launch gate (node tests/check-launch.mjs): eight yes/no questions. Today seven are open, and it says which. |
| P14 | Nice | Patched | A tap on an enlarged picture closed it | Only the dark area around the picture and the button close it. Pinch-zoom works. |
| P15 | Nice | Patched | Screen readers read three things for every tile, and one wrong poster | Tile pictures are silent decoration now; the poster is described as what it shows. |
| P16 | Nice | Patched | Search engines got the day of a concert, not the hour | Addresses of the venues (Y07) complete this data. |

## Content only Yaiza can supply

| Nr. | Dringlichkeit | Stand | Punkt | Was zu tun ist |
| --- | --- | --- | --- | --- |
| Y01 | Blocker | Needs Yaiza | Her project „Nebenan“ is never explained | Text and a picture for „Nebenan“. This is the most urgent content: the date is 4 December. |
| Y05 | Should | Needs Yaiza | Example tones stand in for three recordings; one song has no title | Three audio files (mp3 or wav) and the title of the song from „Strengthening Families“. For that song also the consent of Jaynie Brown or her publisher: a translation put online needs it. And whether she is a GEMA member. |
| Y12 | Should | Needs Yaiza | A flutist’s page without a single note | One or two recordings she has the rights to. |
| Y07 | Should | Needs Yaiza | Dates: how do we get tickets, what does it cost, where exactly? | Per date: ticket or registration link, price or „Eintritt frei“, address. |
| Y08 | Should | Needs Yaiza | Courses: no price, no start, no way to enrol | Per course: day and time or „auf Anfrage“, price or who sets it, where to register. |
| Y10 | Should | Needs Yaiza | Where is she? | Her region in her own words, for example Rhein-Main and Detmold, and how far she travels. |
| Y11 | Should | Needs Yaiza | Concerts are told as stories, not as something one can book | For the programmes she wants to sell: age, length, cast, space and technology. |
| Y09 | Should | Needs Yaiza | Is this the right flyer, and may its facts stand? | Is it the same workshop? May the price be shown? (Her phone number and Gmail address are already cut off.) |
| Y06 | Should | Needs Yaiza | Two photos are too small | The original files of both photos. |
| Y13 | Should | Needs Yaiza | „Zweite Runde“ is listed as an award | Her wording, and an update after 4 December. |
| Y14 | Should | Needs Yaiza | Which of her two opening sentences? | Version 1 („… unterrichte die Kleinsten und spiele Flöte auf der Bühne, im Orchester und in Jam Sessions“) or version 2 (shown). |
| Y15 | Should | Needs Yaiza | „Sie“ on one page, „du“ on the next | Du or Sie. |
| Y16 | Nice | Needs Yaiza | The page opens with two exam concerts | Which programme should lead. |
| Y17 | Nice | Needs Yaiza | Press only shows the work with children | Any press about her playing. |
| Y18 | Nice | Needs Yaiza | Nothing tells parents why they can trust her with their child | Whether she wants to say this, and what is true. |
| Y19 | Nice | Needs Yaiza | No CV or press kit to take away | Her CV, a photo cleared for press use. |
| Y20 | Nice | Needs Yaiza | „Kleine Klangmacher“ appears only in the mail address | What „Kleine Klangmacher“ is; whether she wants a mail address with her name. |
| Y23 | Nice | Needs Yaiza | Three spellings to confirm | Three short answers. |

## Parked on your word

| Nr. | Dringlichkeit | Stand | Punkt | Was zu tun ist |
| --- | --- | --- | --- | --- |
| X01 | Nice | Needs Leonard | Impressum and Datenschutz, photo rights, the old site | Nothing done. The launch gate still refuses dashed placeholders, so the legal pages cannot be forgotten. The privacy text already has paragraphs for the form and the counter that appear once they are switched on. |
