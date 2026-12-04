# ILC Registry

## Quick start in dev mode

This will use SQLite database as default one, located in `server/dbfiles`

```bash
$ npm install
$ npm run migrate
$ npm run seed
$ npm run dev
```

And then browse to [http://localhost:4001/](http://localhost:4001/).

The default credentials are:
**root / pwd** - for admin access.
**readonly / pwd** - for read only access.

## Use MySQL as database

1. Copy `.env.example` to `.env` in the `registry` directory
2. Set `DB_CLIENT` to `mysql`
3. Ensure mysql service is up by running `docker compose up mysql` in the root folder
4. Start application with

```bash
$ npm install
$ npm run migrate
$ npm run seed
$ npm run dev
```

## Use PostgreSQL as database

1. Copy `.env.example` to `.env` in the `registry` directory
2. Set `DB_CLIENT` to `pg`
3. Ensure mysql service is up by running `docker compose up postgres` in the root folder
4. Start application with

```bash
$ npm install
$ npm run migrate
$ npm run seed
$ npm run dev
```

## Return database to a clean state

```bash
$ npm run reset
```

## Run tests in the SQLite database

This command ignores `.env` file

```bash
$ npm run test
```

## Run tests in the MySQL database

Assuming database is up via docker-compose  
This command ignores `.env` file

```bash
$ npm run test:mysql
```

## Run tests in the PostgreSQL database

Assuming database is up via docker-compose  
This command ignores `.env` file

```bash
$ npm run test:postgres
```

## Secure session on production

To set the session cookie as secure, set the environment variable AUTH_COOKIE_SECURE=true. Note that you will need to use an HTTPS forward proxy to access the registry admin panel.

## Session lifetime

A logged in user stays logged in for 7 days after their last request to the registry. Set the environment variable AUTH_SESSION_MAX_AGE to a number of seconds to change it. With AUTH_SESSION_MAX_AGE=0 the session ends when the browser is closed, or a day after login.

The role of a user is read at login, so a change of the role or a removed auth entity takes effect when the session ends.
