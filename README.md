# Calendar setup

1. Run `docker compose up -d --build`.
2. For a new, empty database only, import the initial data:
   `docker compose exec -T calender_db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /host-machine/dump.sql'`
3. Before upgrading an existing installation, back up its database. Apply the
   account migration **once**, after the initial data has been imported:
   `docker compose exec -T calender_db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < auth-migration.sql`
4. Apply the color-key year migration **once**:
   `docker compose exec -T calender_db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < color-keys-year-migration.sql`
5. Apply the blank color-key labels migration **once**:
   `docker compose exec -T calender_db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < blank-color-key-labels-migration.sql`
6. Open the web service on its configured port and create the first account. It claims the
   existing calendar data; subsequent accounts get their own calendars.
   Create this account before exposing the app to anyone else.

The initial dump drops and replaces calendar tables. Never import it over an
existing calendar. The migration adds ownership columns without deleting data;
do not rerun it or import the old dump after applying it.

For an existing installation that already has the account migration, back up
the database and apply the year preference migration once:

`docker compose exec -T calender_db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < year-preference-migration.sql`

Existing installations must also back up the database and apply the color-key
year migration once, before running the updated application:

`docker compose exec -T calender_db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < color-keys-year-migration.sql`

After backing up, apply the following migration once. It preserves 2026 and
2027 color-key labels and clears other years' labels for all accounts:

`docker compose exec -T calender_db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"' < blank-color-key-labels-migration.sql`

## Usernames

Usernames can be 3-254 characters long and contain letters, numbers,
underscores, `@`, `.`, `+`, and `-`, so an email address can be used as a
username. Usernames remain case-insensitive; using an email address does not
verify email ownership.

If the account migration was already applied with the old 40-character limit,
expand the existing column without rerunning the migration:

`docker compose exec -T calender_db sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" -e "ALTER TABLE users MODIFY username VARCHAR(254) NOT NULL;"'`

## Calendar views

Use the header's **Year** field and **Go** button to change the year. The
selection is saved to your account and follows you across devices. A new
account defaults to the current year until a year is selected.
The current month's bottom tab has a red marker when viewing the current year;
the tab for the open view has a yellow glow.

The header's **Hide weekends** toggle is on by default in both the monthly and
yearly views. Turn it off to show Saturday and Sunday again. The preference is
remembered in this browser. Hiding weekends does not delete their colors or notes.

The header shows the number of visible empty days: uncolored days in the yearly
view, or days without notes in the monthly view. When **Show day colors** is
enabled, colored days are also excluded from the monthly count. The count updates
as you edit and excludes weekends when they are hidden.

Enable **Gray out past days** to dim dates before today and exclude them from
the count in either view. Today is based on your device's local date. The
setting is remembered in this browser and does not change colors or notes.

In a monthly view, enable **Show day colors** to show faint backgrounds matching
the dashboard's saved date colors. Past-day shading remains visible on top. This
browser preference does not change the dashboard or affect notes.

On the dashboard, color-key labels and date colors autosave after a short pause.
The sidebar shows the save status. **Save Changes** remains available to save
immediately or retry a failed save.
Color keys are saved separately for each year. New years start with blank
labels except for the editable **Reset** key. Changes to one year do not alter
another year's keys.

## Internet deployment

The default configuration is for local development only. Before exposing the
app to the internet:

- Put an HTTPS reverse proxy in front of the web service. The default port is
  bound to `127.0.0.1:8080` for a proxy on the same host. A proxy in a separate
  container needs an appropriately restricted shared Docker network instead.
- Set `APP_SECURE_COOKIES=1` in the Compose environment and recreate the web
  service. Cookies require HTTPS with this setting.
- Configure the proxy to rate-limit requests to `/login.php`, including account
  creation, and restrict request body sizes. The application also temporarily
  locks individual accounts after repeated failed logins.
- Replace the development MySQL passwords with strong, unique secrets and
  supply `MYSQL_PASSWORD` and `MYSQL_ROOT_PASSWORD` through a protected
  environment file or secret manager. For an existing database, change the
  actual MySQL user passwords as well; changing Compose variables alone does
  not update an initialized database. MySQL is not published to the host.
- Keep PHP, MySQL, Docker, and the proxy updated. This application does not
  currently provide email verification, password recovery, or multi-factor
  authentication.

For example, define an Nginx `limit_req_zone` in the `http` block and apply it
to the `/login.php` location; proxy both that location and `/` to the web
service. Obtain and maintain a trusted TLS certificate before allowing traffic.
