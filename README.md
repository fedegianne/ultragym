# UltraGYM

Version 1.2.3 · Offline-first PWA.

**UltraGYM** is a personal strength training tracker designed to make workout logging, performance analysis and long-term progress tracking simple and customizable.

Record workouts, track repetition records, monitor strength relative to bodyweight and customize your exercise library without relying on subscriptions or online services.

Free, offline-capable and without accounts, advertisements or subscriptions.

## Installation

**[Open UltraGYM](https://fedegianne.github.io/ultragym/)**

UltraGYM is a Progressive Web App (PWA) that can be installed directly on your device without using an app store.

### iPhone / iPad

1. Open the app link in Safari.
2. Tap the Share button.
3. Select **Add to Home Screen**.
4. Enable **Open as Web App**, if available.
5. Tap **Add**.

### Android

1. Open the app link in Chrome.
2. Tap the three-dot menu.
3. Select **Install app** or **Add to Home screen**.
4. Confirm the installation.

The app can also be used directly from a desktop browser.

## Features

- Custom workout logging.
- Customizable exercise library with six measurement types.
- Previous performance suggestions.
- Adjustable rest timer with visual, audio and optional vibration alerts.
- Equipment tracking, including belt, straps and wrist wraps.
- Optional RPE, RIR and set notes.
- Interactive workout calendar and workout recaps.
- Estimated one-repetition maximum (1RM).
- Repetition-specific personal records.
- Absolute and bodyweight-relative performance graphs.
- Exercise history and favourite exercises.
- Optional bodyweight tracking.
- Customizable muscle groups and equipment.
- Metric and imperial measurement units.
- Automatic, light and dark appearance modes.
- Offline functionality.
- Local data storage with backup and restore.
- CSV export of workout records.

## How to use

### Home

Start a new workout, resume an unfinished session, review your latest workout or record your bodyweight.

Bodyweight tracking is optional and independent of workout logging.

### Workout

Select an existing exercise or create a new one directly from the exercise search.

Exercises support the following measurement types:

| Measurement type | Example |
|---|---|
| Weight × reps | Bench press |
| Bodyweight × reps | Pull-ups |
| Time | Plank |
| Weight × time | Weighted plank |
| Distance | Walking |
| Weight × distance | Farmer's walk |

Enter the relevant measurements and press **LOG** to save a set.

The logger suggests the most recent set performed during the current workout. For the first set of an exercise, it suggests the first set from its previous session, when available.

Expand Set details to record equipment, RPE or RIR, and optional notes.

Exercise statistics update as sets are logged. Tap Volume or Est. 1RM to display recent performance graphs.

Open Current workout to review, edit or delete logged sets, add workout notes and finish the session.

Sets are saved immediately, allowing unfinished workouts to be recovered after closing the app.

### Rest timer

Logging a set automatically restarts the rest countdown.

Tap the timer to enter a custom duration, select a preset or adjust the time using the ±30-second buttons. The timer can also be started or stopped manually.

Switching exercises does not interrupt the countdown.

Available completion alerts include:

- Full-screen white pulses followed by a persistent green glow.
- Triple-beep audio alarm.
- Vibration on supported devices.

Alerts can be configured independently in Settings. Audio playback and vibration depend on browser and device support.

Two audio playback modes are available: Mix with music and Media playback. Their behaviour may differ depending on silent mode, music playback and operating system restrictions.

Background and locked-screen alarms are not guaranteed. The countdown remains accurate when the app is reopened.

### Calendar

Browse completed workouts using the monthly calendar.

Previous workouts can be inspected, edited or deleted. Workouts can also be added manually to past dates.

Only workouts recorded today can be resumed as active sessions.

### Records

Browse exercises and their best performances, search by name, filter by muscle group and pin favourite exercises to the top.

Each exercise provides three sections:

- **Rep records:** the best weight achieved for each recorded repetition count.
- **Graphs:** estimated 1RM, heaviest weight, training volume, sets and repetitions, where applicable.
- **History:** previous exercise sessions and their individual sets.

Personal records can be displayed for the last year, last two years or all time.

Graphs support 1-month, 3-month, 6-month, 1-year and all-time ranges.

Applicable statistics can be displayed in absolute units or relative to historical bodyweight. Equipment filters allow comparisons between performances with and without specific equipment.

Estimated 1RM is calculated using the selected Epley or Brzycki formula and a configurable repetition cutoff.

### Exercises

Create and customize exercises, including their names, measurement types, muscle groups and permanent notes.

Weighted and unweighted bodyweight exercises are treated separately. Weighted bodyweight exercises can optionally include bodyweight in their estimated 1RM calculations.

Exercises can be renamed, merged, archived or permanently deleted.

Archiving preserves historical records. Merging combines compatible exercise histories. Permanent deletion removes the exercise and its associated sets.

### Bodyweight

Record, edit or delete dated bodyweight measurements and visualize changes over time.

Relative strength calculations use the most recent bodyweight measurement available on or before the workout date.

### Settings

Customize appearance, measurement units, estimated 1RM calculations, weight adjustment increments, rest timer alerts, equipment and muscle groups.

Settings also provides backup, restore and CSV export functionality.

## Data and privacy

All personal records are stored locally on your device using IndexedDB. No personal records are uploaded to an external database.

The app does not require an account and does not automatically synchronize data between devices.

Cloudflare Web Analytics is used to collect aggregate website usage statistics without accessing personal records stored within the app or using tracking cookies.

For further information, see the [Cloudflare Privacy Policy](https://www.cloudflare.com/privacypolicy/).

## Backup and restore

Export your workouts, exercises, bodyweight measurements and settings as a JSON backup file from Settings.

Previously exported files can be imported using Restore JSON. Restoring a backup replaces the current app data.

CSV export is also available for analyzing workout records in external applications. JSON remains the complete backup format.

**Always create a backup before:**

- Removing or reinstalling the app.
- Clearing browser or application storage.
- Changing or resetting your device.

Keep backup files in a safe location, such as iCloud Drive, Google Drive or your computer.

## Emergency backup reminder

Configure emergency backup reminders from Settings → Data and backups.

Available frequencies are:

- Every day.
- Every 7 days (default).
- Every 30 days.
- Never.

A reminder appears when an initial backup is needed or when records have changed and the selected interval has elapsed.

Emergency exports use the fixed filename `ultragym-emergency.json`, allowing the previous emergency backup to be replaced rather than creating multiple dated files.

Save the file outside the app. Empty emergency exports are prevented.

Both regular and emergency JSON backups can be restored using the same Restore JSON function.

The app cannot automatically overwrite external files or verify that an export has been saved. The displayed export timestamp refers to the export request.

## Code structure

UltraGYM is built using HTML, CSS, vanilla JavaScript, IndexedDB and Service Workers.

No external dependencies or build tools are required.

- `index.html`, `styles.css`: application layout and styling.
- `js/app.js`: interface and application workflows.
- `js/model.js`: data structures, validation and calculations.
- `js/db.js`: local database management.
- `js/charts.js`: graph generation.
- `backup.js`: backup exports and reminder management.
- `sw.js`, `manifest.json`, `icons/`: offline support and installation.

## Planned features

- Predefined training programs, including Starting Strength, 5/3/1, Juggernaut and Reverse Juggernaut.
- Custom multi-week training programs with progression rules.
- Dedicated workout history import tools.
- Plate calculator.
- Muscle group training statistics.
- Strength milestones and achievements.

## Updates

After the first successful online launch, the app can be used without an internet connection.

Updates are downloaded automatically when an internet connection is available. Reopening the app may be necessary to activate a new version.

Application updates normally preserve locally stored records.

### v1.2.3

- Added exercise-focused workout recaps with historical and set-by-set comparisons.
- Made routine editor days collapsible.
- Compact section headers, typography and spacing.

### v1.2.2

- Match the height of Custom workout and Use routine on the home page.

### v1.2.1

- Show custom workout or routine and day names in Last workout and Calendar.

### v1.2.0

- Custom routines with named workout days, ordered exercises and set and repetition, duration or distance targets.
- Guided routine workouts and suggested next workout day.
- Clarified iOS alarm behaviour when mixing with music.

### v1.1.11

- Improved workout suggestions using the last logged set of the current session.
- First-set suggestions use the first set of the previous session.

### v1.1.10

- Selectable audio playback modes for rest timer alarms.
- Improved dismissal of visual alerts to prevent accidental activation of underlying controls.

### v1.1.9

- Added a locally bundled triple-beep audio file with offline support and Web Audio fallback.

### v1.1.8

- Improved audio session management during rest timer alarms.

### v1.1.7

- Improved coexistence between alarm audio and music playback.

### v1.1.6

- Added playback audio session support for compatible devices in silent mode.

### v1.1.5

- Added audio and optional vibration alerts.
- Independent alarm preferences and sound testing.

### v1.1.4

- Updated light and dark colour palettes.

### v1.1.3

- Optimized repetition record calculations and historical bodyweight lookups.
- Improved mobile graph readability and performance.
- Added progressive loading of bodyweight history.

### v1.1.2

- Added permanent exercise deletion.

### v1.1.1

- Added collapsible Settings sections.
- Standardized application branding.

### v1.1.0

- Added external emergency backups and configurable reminders.
- Standardized backup, privacy and appearance settings.

### v1.0.1

- Added customizable muscle groups.
- Added permanent deletion of custom equipment.
- Improved the full-screen visual rest timer alarm.
- Added Cloudflare Web Analytics.

### v1.0.0

- Initial release with workout logging, exercise management, rest timer, calendar, records, graphs, bodyweight tracking and offline support.