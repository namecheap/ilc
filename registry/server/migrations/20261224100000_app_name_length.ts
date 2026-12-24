import { Knex } from 'knex';

async function setAppNameLength(knex: Knex, length: number): Promise<void> {
    // Only the type changes: "name" is a primary key, so its NOT NULL must stay untouched
    const typeOnly = { alterNullable: false, alterType: true };
    await knex.schema.alterTable('apps', (table) => {
        table.string('name', length).alter(typeOnly);
        table.string('wrappedWith', length).alter(typeOnly);
    });
    await knex.schema.alterTable('route_slots', (table) => {
        table.string('appName', length).alter(typeOnly);
    });
}

/** Keep in sync with APP_NAME_MAX_LENGTH in server/apps/interfaces */
export async function up(knex: Knex): Promise<void> {
    await setAppNameLength(knex, 100);
}

export async function down(knex: Knex): Promise<void> {
    // The type change casts to varchar(50), which would cut longer names without an error
    const longName = await knex('apps').whereRaw('length(name) > 50').first('name');
    if (longName) {
        throw new Error(`Can't shorten app names to 50 characters: "${longName.name}" is longer`);
    }
    await setAppNameLength(knex, 50);
}
