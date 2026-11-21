# Lumen parent PIN

Source: `../SPEC.md` line 6 and the Change log (Nov 21 2026: "The Family side is locked behind a parent PIN so the child cannot get into it", replacing press-and-hold). This combines input from Design (when the PIN is set, what it guards) and Build (the recovery code). Daylan approved the defaults on Nov 21 2026 (`open-questions.md` 13–16): 4-digit PIN, 5 free tries then a 30-second wait, an 8-character recovery code, and the answer key behind the PIN. The one small point still marked **Proposal** below (the easy-PIN warning) was not part of those questions.

The PIN is a gate on one shared device, not a login. There are no accounts, no server and no email, so nothing can be sent to the parent and nothing can be verified from outside. The PIN only has to stop a child, and it must never cost the family its progress.

## 1. What the PIN guards

Behind the PIN:
- the whole Family view (recommendation, accuracy by skill, misses, recent sets, streak and marks detail)
- add, edit and remove a learner, including changing a learner's grade, operations, set size and timed setting (the Home "Change" link asks for the PIN)
- turning the Paper answer key on (the spec says "the adult can turn on"; without the PIN a child could print the answers) (`open-questions.md` 16, decided Nov 21 2026)
- changing the PIN and making a new recovery code

Not behind the PIN: Home, Start practice, tapping a path row, Paper without the key, and switching between learners on Home.

## 2. The PIN

- **4 digits** (0000–9999), entered on the same keypad as practice. **Why 4:** parents know 4-digit PINs from phones and cards, it is quick to type every time Family opens, and with the wrong-PIN delay in §4 it is enough against a child. A longer PIN would add friction for the parent and no real protection on a device the child can wipe anyway (§7).
- It is typed twice when set. `1234`, `0000` and all-same digits are allowed but get a one-line warning ("Easy to guess."). **Proposal:** a warning, not a ban.
- No PIN hint is stored.

## 3. When it is set

- **First run:** the first screen is "Set a parent PIN" (enter twice), then the recovery code (§5), then the first learner's four Setup steps. The child starts only after that.
- **Skip is not allowed.** The spec says the Family side is locked so the child cannot get into it. If PIN setup could be skipped, every family that skipped it would have Family open, and adding the PIN later would rely on someone remembering to do it. The parent is always there at first run, because a child cannot read or finish Setup step 1 alone in kindergarten or grade 1. Setting the PIN takes under a minute.
- **A record without a PIN** (for example one restored from an early test build): Home works, and the first attempt to open Family shows "Set a parent PIN" before anything else.
- **Changing the PIN:** inside Family, enter the current PIN again, then the new one twice. The recovery code stays the same.

## 4. Opening Family, and wrong PINs

- The PIN is asked **every time** Family opens: from the Student / Family switch, the Home "Change" link, and the Paper key toggle (turning the key on; decided Nov 21 2026).
- **Correct PIN:** Family opens.
- **Wrong PIN:** "That PIN is not right." The app goes back to the Student view. Nothing is revealed.
- **Relock:** Family locks again on switching to Student, on reload or reopening the app, and after 5 minutes with the page hidden or idle.
- **No lockout for the first 5 wrong PINs in a row.** After 5, each further try must wait **30 seconds** ("Try again in 30 seconds."). A correct PIN or recovery code resets the count. The count and the wait-until time are stored in the record, so reloading does not skip the wait.
  - Why: the parent is never locked out for long, while guessing all 10,000 PINs at one try every 30 seconds would take about 3.5 days.
  - The next time the parent opens Family, it says "3 wrong PIN tries since you last opened Family." It is honest and calm, with no alarm.

## 5. Forgotten PIN: recovery code

- **When the PIN is first set**, the app shows a **recovery code once**: 8 characters from an alphabet without look-alikes (`ABCDEFGHJKMNPQRSTUVWXYZ23456789`, no 0, O, 1, I or L), in two groups of four, e.g. `K7QF-3MXR`. It has about 40 bits of randomness, which is ample with the wrong-try wait and comes from `crypto.getRandomValues`.
- The screen says: "Write this down and keep it away from the child. It is the only way to reset the PIN without losing progress." There is a **Print this code** button (prints only the code and that sentence). Continuing needs "I have written it down".
- The code is never shown again and is stored only as a salted hash (§6).
- **Using it:** "Forgot PIN?" on the PIN screen → enter the recovery code.
  - **Right code:** set a new PIN (twice). Then a **new recovery code** is shown once, as above. The old code no longer works. Progress, learners and marks are untouched.
  - **Wrong code:** "That code is not right." Nothing changes: the PIN, the code and the data all stay as they were. Wrong codes count toward the same delay as wrong PINs (§4).
- **Make a new recovery code** (inside Family): shows a new code once; the old one stops working. Use this if the paper is lost or the child may have seen it.
- **Fallback when both are lost:** clear this site's data in the browser settings. This removes Lumen's whole record, so **all progress for every learner is lost**, and the app starts at first run. The Family view and `pin.md` say so plainly.

### Why the recovery code (brief comparison)

| Reset method | Stops a child? | Keeps progress? | Parent effort | Verdict |
|---|---|---|---|---|
| Recovery code shown once (Build) | Yes, if kept away from the child: it is a secret with about 40 bits, not a skill | Yes | Write down one code once | **Chosen** (decided Nov 21 2026) |
| Clear browser data only (Design) | Yes, but the child gains nothing: the data is gone | **No**, everything is lost | None up front, very costly later | Fallback only |
| Type a confirmation phrase | No: any child who can read can type it | Yes | Low | Rejected: not a lock |
| Answer a grade-8 problem set | No for a grade 7–8 learner or an older sibling; it tests skill, not being the parent | Yes | High every time | Rejected: wrong thing tested |

**Honest limits.** Any lock in a local web app can be beaten by clearing site data, opening developer tools, or using another browser profile. Clearing data also wipes the record, so the child ends up with an empty Lumen and nothing to see. Reading the record in developer tools shows only hashes. A 4-digit PIN hash can be brute-forced offline in seconds by someone who copies the record and knows how; that person is not who this lock is for. The PIN keeps an ordinary child out of the parent's view. It is not security against a determined adult.

## 6. Storage

In the local record (`data-model.md`, `parentLock`):
- `pinHash`, `pinSalt`: PBKDF2-HMAC-SHA-256 through WebCrypto, 16-byte random salt, **150,000 iterations**, 32-byte output, base64. About 0.1–0.3 s per check on a phone, so each guess costs time and the parent does not notice.
- `recoveryHash`, `recoverySalt`: the same scheme for the recovery code. The code is upper-cased and its dashes removed before hashing.
- `kdf: { name: "PBKDF2-SHA-256", iterations: 150000 }`, so the scheme can be changed later by migration.
- `failedTries`, `waitUntil`, `failedSinceOpen`: §4.
- `pinSetAt`, `recoverySetAt`.
- The PIN and the recovery code are **never stored in plain text** anywhere: not in the record, not in logs, not in the URL, not in any other key. They are held in memory only while being checked and then dropped. Comparison is on the hashes.

## 7. Not in scope

No accounts, email, SMS, cloud backup or biometrics (the spec excludes login and sync). There is no "parent mode" timer beyond §4, and there is no separate child PIN.
