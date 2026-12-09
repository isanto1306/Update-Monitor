# Update Monitor

Update Monitor is a self-hosted web application for ZimaOS that checks Docker applications for image and version updates and provides per-application update policies, targeted checks, update installation, backup and restore workflows, and runtime information.

## Screenshots

### Dashboard

Overview of monitored Docker applications, update state, runtime status and available actions.

![Update Monitor dashboard](https://isanto1306.github.io/zima-appstore/apps/io.github.isanto1306.update-monitor/assets/screenshot-1-dashboard.webp)

### Application details

Detailed information for an individual application, including image source, installed version, digest information, backup controls and self-protection.

<p align="center">
  <img src="https://isanto1306.github.io/zima-appstore/apps/io.github.isanto1306.update-monitor/assets/screenshot-2-details.webp" alt="Update Monitor application details" width="430">
</p>

### Automatic updates

Configure update policy, schedule, weekdays, immediate installation and backup behavior for each application.

![Update Monitor automatic updates](https://isanto1306.github.io/zima-appstore/apps/io.github.isanto1306.update-monitor/assets/screenshot-3-auto-updates.webp)

### Backup and restore

Manage backup retention, stored backups, restore operations and cleanup from the built-in backup interface.

<p align="center">
  <img src="https://isanto1306.github.io/zima-appstore/apps/io.github.isanto1306.update-monitor/assets/screenshot-4-backups.webp" alt="Update Monitor backup settings" width="800">
</p>

## Requirements

- ZimaOS / CasaOS App Management
- Docker with access to `/var/run/docker.sock`
- A host where port `9001` is available

> **Security note:** Access to the Docker socket is highly privileged. Run Update Monitor only on a trusted host and protect the web interface with a strong username, password, and session secret.

## Installation from source

```bash
cp .env.example .env
```

Edit `.env` and replace all `CHANGE_ME` values. Then start the application:

```bash
docker compose up -d --build
```

Open:

```text
http://YOUR_SERVER_IP:9001
```

## Persistent data

Update Monitor stores runtime state and backups in local directories that are excluded from Git:

```text
./cache
./backups
```

Do not commit `.env`, `cache`, or `backups`.

## Backups

Two backup modes are available:

- **Quick backup**: stores Docker/Compose state. It is not a complete rollback when an application has persistent data that may be migrated by a newer application version.
- **Full app backup**: also copies detected application data/volumes while the affected containers are stopped, then restarts them after the backup.

For version rollback of stateful applications, use a full app backup.

## GitHub API token

A GitHub token is optional and can increase GitHub API limits. It can be supplied through the application settings or with `UPDATE_MONITOR_GITHUB_TOKEN`. Never commit a real token.

## Privacy

The repository contains no user-specific `.env`, cache data, backup data, NAS hostnames, local IP addresses, or private filesystem paths. Runtime information stays on the host unless the user explicitly sends it elsewhere.

## Version

Current release: **v0.3.433**

v0.3.433 reduces CPU usage in ZimaOS testing by avoiding repeated Compose metadata requests to the ZimaOS App Management service. It also adds optional snowfall from December 1 through December 31. The browser remembers the snowfall toggle, flake size, and flake count. The animation pauses in background tabs and respects reduced-motion preferences.

v0.3.431 handles confirmed manual-update completion when a browser request remains pending, so INSTALLATION 100 % no longer remains stuck. Docker update operations and the card layout remain unchanged.\n\nv0.3.430 refreshes cards after automatic Docker updates finish so a completed `INSTALLATION 100 %` is not left on screen until F5. No Docker update execution logic or approved card layout was changed.

v0.3.429 fixes chevron collision in the localized toolbar sort selector by slightly widening only this dropdown and reserving space for its icon; unrelated selectors and Docker update logic are unchanged.

v0.3.428 preserves the real manual Docker update failure diagnostics in the UI: failing step, affected container, and original technical cause with credential redaction. The Docker update, backup and digest-verification decisions are unchanged.

v0.3.427 separates main-application version updates from newer independent sidecar versions. Auxiliary VERSION_UPDATE results remain visible as informational details, without triggering whole-app update status or a cross-tag automatic installation. Same-tag IMAGE_UPDATE handling, digest verification and backup/restore workflows remain unchanged. Regression tests cover Nametag with Alpine, primary-version updates, and shared-release image groups.

v0.3.426 prevents temporary self-update helper containers from appearing as separate apps, clears stale helper entries, verifies rollback after a timeout, and defers policy changes until a successful self-update.\n\nv0.3.425 restores fixed-version to moving-tag self-update changes through an external helper, validating the Compose change before applying it, verifying the target digest after recreation, and attempting Compose rollback on failure. Docker/ZimaOS behavior requires verification on a real installation.\n\nv0.3.424 fixes Install Monitor main-container detection, prevents the Registry sidecar from being mistaken for the app, and resolves the published app icon when ZimaOS omits service-level labels.\n\nv0.3.423 was an intermediate build and is superseded by v0.3.424 after complete frontend synchronization.\n\nv0.3.422 adds a localized backup expiry column using the current global retention policy and surfaces primary-image version hints when exact digest resolution is unavailable, without changing version-update eligibility.

v0.3.421 prioritizes primary application image groups over auxiliary Watchtower/database containers for app-level version display and policy selection.

v0.3.420 supplies the bundled Update Monitor logo URL as a fallback when the app is installed without the Docker `icon` label. This targets the dashboard tile after reinstalling through ZimaOS.

v0.3.419 corrects stale follow-tag normalization status when changing the tracked channel and persists policy-state changes during refresh. The reported browser reload and update-install issues are not yet independently verified as fixed.

v0.3.417 fixes the empty web dashboard caused by an extra JavaScript brace accidentally injected into the uninstall completion flow in v0.3.413. The frontend synchronizer now repairs the legacy markup, and the release workflow validates every inline JavaScript block in the complete HTML with Node.js before publishing. Existing uninstall and Docker-discovery features are retained.

v0.3.415 corrects the checkbox handler migration to stable stack keys while retaining Casa Drop AppData cleanup and the centered result dialog.

v0.3.414 preserves the uninstall folder checkbox during operation and includes the Casa Drop cleanup/dialog fixes from v0.3.413.

v0.3.413 adds local AppData ownership fallback and a centered cleanup diagnostic dialog.

v0.3.412 improves exclusive AppData ownership matching for namespaced Compose projects such as Casa Drop while preserving shared-data deletion safeguards.

v0.3.411 automatically discovers new Docker containers using Docker events and a 60-second local reconciliation, without triggering full update scans.

v0.3.410 aligns the right-hand scrollbar's top arrow visually with the fixed horizontal rule underneath the Backup overview column headings. Only the backup list scrollport is shifted upward by 7px, with compensating top padding preserving the list's text and layout. Mobile padding has the same correction; manual zoom, fixed headings, backup actions, and settings are unchanged.

v0.3.409 keeps the central Backup overview's column headings (Name, Date, Type, Size, Action) and their horizontal dividing line fixed above the scrolling backup entries. The slim scrollbar now begins immediately below the header rule, without affecting the title, statistics, sorting, backup actions, language support, or manual scaling. The header and list share fixed column widths and synchronize horizontal movement on narrow viewports.

v0.3.408 applies the existing 105–150% Manual display scale only to the central Backup overview and its delete confirmation. Width/height are capped per viewport and the backup header reflows on narrower layouts. The display-settings controller (`static/layout-options.js`) is byte-for-byte unchanged from the working v0.3.405/0.3.407 revision; all other dialogs are untouched.

v0.3.407 restores the display settings and manual grid layout code exactly as in v0.3.405 by reverting static/layout-options.js to its last working revision. The v0.3.406 backup-dialog manual zoom change is removed. Existing backup overview features remain unchanged.

v0.3.406 connects the central backup overview and its centered deletion dialog to the existing Manual display scaling (105–150%). Both windows now use the same scale as the main UI, with viewport-based width and height constraints and a responsive backup header to prevent clipping. Automatic display mode, backup data loading, sorting and deletion remain unchanged.

v0.3.405 removes the entire surrounding box, internal backgrounds, and vertical divider from the Backup count and Used storage indicators. Each label appears above its corresponding value, horizontally centered in a clean two-group text-only header. The existing font sizes, backup features, and scrollbar geometry are unchanged.

v0.3.404 makes the two backup statistic fields truly content-sized, eliminating the large unused space inside the boxes. The panel uses intrinsic column widths and reduced horizontal and vertical padding; the original 11px labels and 15px values remain unchanged on desktop. Existing backup functions, sorting, scrolling and modal behavior remain unchanged.

v0.3.403 further compacts the top-right backup summary: the two-column status panel is 310px wide and 48px high with 11px labels and 15px values, retaining readable storage labels in every language. The backup table's slim native scrollbar ends above the dialog's bottom rounded corner. Backup listing, sorting, deletion, and scroll locking remain unchanged.

v0.3.402 removes both icons from the top-right backup count and used-storage status panel, reduces its width from 400px to 355px and height from 64px to 56px, positions it a little farther left from the close button, and renders the right-side backup list scrollbar thinner. All backup listing, sorting, delete confirmation, and scroll-lock behavior is unchanged.

v0.3.401 moves the backup count and used storage from separate cards on the left into one outlined, two-column status panel on the top right of the central backup dialog. The design mirrors the existing Installed/Version status panel, with separate archive and disk icons, a fine vertical divider, and responsive behavior. Backup inventory, sorting, deletion, and close-button behavior are unchanged.

v0.3.400 aligns the header backup icon's overall SVG dimensions with the settings gear at 28 × 28 px while adjusting its lid from 18 × 5 to 16 × 4 viewBox units. The lower archive body and all backup-management behavior remain unchanged.

v0.3.399 restores the standard close-button hit area and blue hover border of the backup overview. The larger X glyph remains unchanged, while the surrounding button once again inherits the normal dialog size. No other backup or modal behavior changes.

v0.3.398 simplifies the central backup overview by removing the redundant Refresh button while keeping automatic backup-list reload on each opening and after deletion. The header close X is enlarged to match the dimensions of the application's other modal close controls. Existing backup operations, sorting, warning alignment, and scroll lock remain unchanged.

v0.3.397 uses the existing shared dialog close button styling for the backup manager and prevents mouse wheel or touch scrolling of the underlying dashboard while the backup overview or its delete confirmation is open. Scrolling within the backup list remains enabled. The v0.3.396 warning-popover positioning and existing backup/update functionality are unchanged.

v0.3.396 fixes the header warning popover anchor after the backup manager icon was added. The yellow pointer now follows the actual warning button position rather than a fixed offset from Settings. The popover repositions only when enough horizontal room exists; on narrow screens its body remains onscreen and only the pointer shifts. Backup management and existing warning content remain unchanged.

v0.3.395 refines the central backup manager: unframed navigation icon, centered in-app deletion confirmation, text-only Refresh in the top header, direct ascending/descending column sorting for Name, Date and Size. The backup counter, storage totals, Type column and all existing backend backup and restore features remain unchanged.

v0.3.394 introduces the central backup overview across all Docker apps, including app names, timestamps, backup sizes, total storage use, sorting by name/date/size and confirmation before deletion. The manager is accessible from the top navigation, has German, English, French, Portuguese and Spanish labels, and leaves existing backup creation, retention and restore workflows in place.

v0.3.393 improves opted-in app uninstall cleanup. Before removal, it snapshots Docker bind mounts and identifies app-owned /DATA/AppData folders. After ZimaOS confirms app/container removal, it verifies remaining folders and safely cleans up exclusive leftovers using an isolated, local, no-network Docker helper. Shared mounts, unknown owners, named volumes and folders outside /DATA/AppData are never deleted. Partial/unverifiable cleanup is reported to the user rather than silently marked fully successful. Existing old orphans are not touched retroactively. Includes new cleanup safety regression tests.\n\nv0.3.392 fixes version-update rollback loops for digest-pinned Compose apps such as Trilium. The version activation wait now verifies each running Docker image against the exact digest or image ID already proven by the successful pull, instead of demanding identical Compose and Docker Config.Image text. If ZimaOS persists the target configuration but keeps the previous container image active, Update Monitor reaches a one-shot forced recreation fallback rather than waiting ten minutes before rolling back. A final verification still rejects mismatched image bytes. Added dedicated offline regression tests, enforced by release CI.\n\nv0.3.391 reconciles digest-pinned apps against the live Docker runtime. A current runtime RepoDigest now wins over a stale cached/Compose digest; the Compose pin is used only as a fallback when Docker exposes no local digest. Manual version selection no longer starts a second update when the selected release is already proven by the running digest, and digest-pinned image refs are compared semantically so harmless ZimaOS/Docker normalization does not trigger a false rollback.\n\nv0.3.390 fixes installed-version detection for digest-pinned images. For refs such as repo:v0.105.0@sha256:..., the immutable digest now wins over a potentially stale textual tag. Update Monitor resolves the running/pinned digest against concrete registry versions, so an image already running v0.106.0 is displayed as v0.106.0 even when ZimaOS retained the older tag text.

v0.3.389 adds safe manual version discovery and switching for intentionally digest-pinned Compose images. Version lists are now loaded for pinned registry images, and a manual version change preserves immutability by resolving and writing the selected tag together with its verified registry digest. Moving-tag follow mode remains blocked for intentional digest pins.

v0.3.388 adds a viewport-safe height cap to all modal settings and selection dialogs. Every modal keeps a 24 px visual safety margin at the top and bottom and scrolls internally when its content exceeds the available height. Manual display percentages are included in the height calculation, while the Docker card layout and its scaling remain unchanged.

v0.3.387 moves the fixed back-to-top arrow another 1.5 px toward the right viewport edge. Desktop right offset is now 10.5 px and the mobile override is 7.5 px. The Docker publish workflow also makes numbered release images immutable and serializes publish attempts, preventing ordinary repository commits from rebuilding the same version and creating repeated self-update prompts.

v0.3.386 moves the fixed back-to-top arrow 4 px farther toward the right viewport edge, increasing the small visual gap between the arrow and the Docker card layout without changing its size, vertical position or behavior. Desktop right offset is 12 px and the existing mobile override is 9 px.

v0.3.385 prevents scheduled, startup and manual full update checks from starting during an Update Monitor self-update restart. The existing in-memory operation lock is now reinforced by the persistent self-update handoff marker, so the exclusion survives the container replacement until the new instance verifies the replacement. The scheduler also skips automatic decisions during that transition and retries normally afterward.

v0.3.384 aligns the Manual percentage typography with the existing Time format selector. The percentage value and percent sign now inherit the same font family, size and weight as values such as 24 hours, while the permanent up/down controls, full-width Display selector and 40 px card safety boundary remain unchanged.

v0.3.383 refines the Manual percentage control inside the full-width Display selector. The custom percentage no longer has its own surrounding border, the percent sign sits directly beside the larger number, and dedicated up/down arrow controls stay permanently visible with extra spacing from the value. The 40 px left/right card safety boundary and Automatic mode remain unchanged.

v0.3.382 restores the Display selector to the same full width as Time format and Language. When Manual is selected, the 105%–150% number input with native up/down controls is shown inside that same selector row on the right, while Manual remains on the left and the normal dropdown control stays available. The 40 px left/right card safety boundary from v0.3.381 remains unchanged.

v0.3.381 improves Manual display scaling with a 40 px safety boundary on both viewport edges. The manual column count now keeps the current number of cards until the scaled cards would cross that boundary, then drops exactly one column as needed. The custom percentage field is placed directly to the right of the Manual selector and displays the complete value including the percent sign, for example 110 %. Automatic remains unchanged.

v0.3.380 simplifies display scaling to only Automatic and Manual. Automatic remains the untouched original responsive layout. Manual keeps the custom 105%–150% input, while the fixed 105/110/115/120/125/130% choices are removed. Existing saved fixed percentage choices migrate automatically to Manual with the same percentage value.

v0.3.379 adds a Manual display option alongside the existing fixed percentages. Manual accepts a custom value from 105% through 150% in 1% steps and stores that value separately, while Automatic remains the untouched original responsive layout. The custom percentage uses the same foreground-only scaling as the fixed choices, including dashboard controls and modal dialogs without scaling the wallpaper.

v0.3.378 refines manual display scaling while leaving Automatic unchanged. Manual choices now run from 105% to 130% in 5% steps. The selected scale applies to the complete dashboard foreground, including the last-check/search/sort toolbar and app cards, plus modal layouts such as Docker information, Backup Settings, Update Channel, Image Source and update-policy dialogs, while the fixed wallpaper remains unscaled. The display selector now uses the same fixed popup behavior as Language so opening it no longer pushes or scrolls the Settings panel.

v0.3.377 restores the original responsive Update Monitor dashboard behavior when “Automatic” is selected. Automatic no longer applies any custom card scaling or display-width thresholds; the existing production grid decides the card layout exactly as before. Manual 100%, 110%, 125% and 130% card scaling remains available only when explicitly selected.

v0.3.376 replaces the experimental fixed 6×4/6×3 dashboard layout with card-only display scaling. Settings now offer Automatic, 100%, 110%, 125% and 130%; Automatic adapts to the available display width while the top bar, search and sorting controls keep their normal size.

v0.3.375 also treats a manual per-app Docker check as an explicit fresh version lookup. Before the targeted scan starts, only that application's GitHub release and digest-to-version cache entries are invalidated, allowing an already-updated rolling image to refresh a stale displayed release immediately.\n\nv0.3.374 invalidates only the affected application's GitHub release catalogue and digest-to-version cache after a successful Docker/Compose update, before the targeted verification scan. This prevents a newly installed rolling image from remaining labeled with the previous release while unrelated app caches stay intact.\n\nv0.3.373 extends backend and API error localization to all five existing UI languages: German, English, French, Portuguese and Spanish. It also restores a generated five-language translation audit so every release checks dictionary and placeholder parity across the actual runtime translations.\n\nv0.3.372 localizes backend and API error messages before they are inserted into translated UI text. German mode no longer mixes a German prefix with raw English backend errors, while English mode keeps the original technical message. The same central localization path also covers action progress and stored automatic-update errors.\n\nv0.3.371 removes the experimental GitHub webhook automation again. Update detection is Registry only, which avoids unnecessary webhook permissions and keeps the existing scheduled Registry checks as the single reliable mechanism. The backup progress improvements from v0.3.368 remain unchanged.\n\nv0.3.368 smooths the visible backup percentage between backend-confirmed progress values. The browser never advances beyond the latest real backend percentage, fast Docker copy jumps are interpolated visually, and a real 100% backup result stays visible before installation begins.\n\nv0.3.367 makes full-backup progress continuous while Docker data is being copied. Update Monitor uses measured copied bytes when a fast size sample is available and otherwise shows a conservative bounded intermediate estimate; visible changes are limited to small steps, and the copy phase can never reach completion until `docker cp` actually exits.\n\nv0.3.366 separates backup progress from installation progress: a backup now completes its own 0–100% phase before installation begins. Manual update installation is also dispatched to a backend worker and followed through short action-progress requests, so long Docker operations are no longer tied to one proxy request that can be reported as HTTP 504.

v0.3.365 hardens moving tag updates such as `:latest`: when a scan advertises a concrete target version, Update Monitor now verifies that the freshly pulled moving tag resolves to the same registry digest as that concrete version before any container is recreated. A lagging or stale moving tag is rejected without changing the app.\n\nv0.3.364 moves the running backup cancel action into the existing backup progress button. The progress percentage remains visible, and the same compact control can be clicked to cancel the backup without adding a second button to the app card.\n\nv0.3.363 adds safe cancellation for a running pre-update backup. Cancelling interrupts the active Docker copy, restores containers stopped for a full backup, deletes the `.incomplete` staging directory, and prevents the update, image-source switch, or update-channel switch from continuing.\n\nv0.3.362 repairs stale concrete-version state for moving numeric channels such as `:2`. Numeric major tags now always use digest-to-release resolution, legacy `previous-scan`/`configured-tag` evidence is rejected for moving channels, and the installed-version cache schema is bumped so old mappings are revalidated.\n\nv0.3.361 fixes stale installed-version display after a moving-tag update. The concrete version is now resolved from the freshly pulled Docker digest and passed to the targeted verification scan. Previous installed-version results are reused only when both RepoDigests and local Docker image IDs are unchanged.

v0.3.360 repairs mixed Compose/runtime channel states. If Compose still points to an old GHCR fixed tag while the live container already runs the Docker Hub channel, Update Kanal now reconciles Compose to the selected live registry/channel instead of falsely reporting that the channel is already active. Automatic rollback verifies the restored original Compose ref, not the stale runtime alias.

v0.3.359 preserves the selected moving Docker channel (for example `:2`) across scans, automatic updates and policy edits. Normal updates resolve the live Docker repository before cached source metadata, and a manual Docker check acknowledges an old automatic-update error so the same stale red message is not immediately rendered again.

The v0.3.359 release workflow compiles the Python backend and runs regression checks for live-registry precedence, channel persistence, stale automatic-error acknowledgement and frontend synchronization before the release image is published.

Update Kanal now actively completes a stored Compose change when ZimaOS leaves the old runtime container in place. It waits for an in-flight replacement first, then sends at most one fallback recreate and verifies the exact target image. Before the switch, the original Docker image ID and RepoDigests are captured; automatic rollback restores those exact local image bits without repulling a mutable tag and verifies runtime stability before reporting success.

Update Kanal is registry-preserving. It changes only the tag on the registry that is actually active in the running container. GitHub project metadata and discovered aliases can no longer turn a Docker Hub channel change into a GHCR change. Registry migrations remain a separate Image Quelle action.

Registry alias verification still accepts an exact Docker image ID match when Docker Hub and GHCR expose different RepoDigests for equivalent image bits, but that compatibility logic is verification-only and no longer selects a different registry for Update Kanal.

Update Kanal no longer starts a second forced ZimaOS container recreate during the Compose channel change. It now waits for the original Compose apply to finish and verifies the target digest. The separate Image Quelle recreate path now prefers the current Docker container ID after replacement.

Update Kanal now treats HTTP 502, 503 and 504 responses as transport interruptions when the backend Docker action is still running. The dialog keeps the action locked, follows backend progress and waits for the targeted verification instead of showing a false failure while ZimaOS is still applying the change.

Update channels are now separated from concrete versions. Moving Docker tags such as latest, stable, next, lts or a major channel such as 2 can be selected directly from the application details with backup, Compose validation, verified pull and targeted post-change verification.

The Port Conflict view now keeps configured conflicts visible and colors runtime status clearly: running is green and stopped is red.

Gateway errors such as HTTP 502, 503 or 504 during a long running update are now treated as an interrupted response first. Update Monitor waits for the existing targeted verification and only reports a failure if the installed result cannot be confirmed.

Self updates now trigger a browser reload as soon as the replacement Update Monitor backend is detected. The browser also compares its loaded frontend version with the backend version during runtime polling and reloads with cache busting when they differ.
