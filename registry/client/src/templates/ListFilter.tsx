import type { ReactElement } from 'react';
import type { RaRecord } from 'react-admin';

import { DomainFilterInput } from '../routerDomains/DomainFilterInput';

export function getListFilters(routerDomains: RaRecord[]): ReactElement[] {
    if (!routerDomains.length) {
        return [];
    }

    return [
        <DomainFilterInput
            key="domainId"
            id="domainId"
            alwaysOn
            source="domainId"
            label="Domain"
            hint="Templates used by the routes of the domain or as its 500 page"
            optionText="domainName"
            resettable
            choices={routerDomains}
        />,
    ];
}
