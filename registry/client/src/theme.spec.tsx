import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { apps } from './apps';
import { renderResource, stubApi, writes } from './testUtils';
import { EMPTY_OPTION_TEXT } from './theme';

const navbar = { name: '@portal/navbar', kind: 'essential', spaBundle: 'https://cdn.example.com/navbar.js' };

function stubApps(app: object) {
    return stubApi({
        '/api/v1/app/@portal/navbar': app,
        '/api/v1/app': [{ name: '@portal/wrapper', kind: 'wrapper' }],
        '/api/v1/shared_props': [],
        '/api/v1/router_domains': [{ id: 1, domainName: 'example.com' }],
    });
}

/** The open list, as a closed select shows the text of its empty option too */
function openList() {
    return within(screen.getByRole('listbox'));
}

describe('theme', () => {
    it('labels the option that clears a select, and clears the value with it', async () => {
        const requests = stubApps({ ...navbar, wrappedWith: '@portal/wrapper' });
        renderResource('app', apps, '/app/%40portal%2Fnavbar');

        const wrapper = await screen.findByRole('combobox', { name: 'Wrapped with' });
        await waitFor(() => expect(wrapper).toHaveTextContent('@portal/wrapper'));
        await userEvent.click(wrapper);
        await userEvent.click(openList().getByText(EMPTY_OPTION_TEXT));
        expect(wrapper).toHaveTextContent(EMPTY_OPTION_TEXT);
        expect(screen.getByText('Wrapped with').closest('[data-shrink]')).toHaveAttribute('data-shrink', 'true');
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() => expect(writes(requests)).toHaveLength(1));
        expect(writes(requests)[0].body).toMatchObject({ wrappedWith: null });
    });

    it('lets a select name that option itself', async () => {
        const requests = stubApps({ ...navbar, enforceDomain: 1 });
        renderResource('app', apps, '/app/%40portal%2Fnavbar');

        const domain = await screen.findByRole('combobox', { name: 'Enforce domain' });
        await waitFor(() => expect(domain).toHaveTextContent('example.com'));
        await userEvent.click(domain);
        expect(openList().queryByText(EMPTY_OPTION_TEXT)).not.toBeInTheDocument();
        await userEvent.click(openList().getByText('No specific domain'));
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() => expect(writes(requests)).toHaveLength(1));
        expect(writes(requests)[0].body).toMatchObject({ enforceDomain: null });
    });

    it('has no such option in a required select', async () => {
        stubApps(navbar);
        renderResource('app', apps, '/app/%40portal%2Fnavbar');

        await userEvent.click(await screen.findByRole('combobox', { name: /Kind/ }));

        expect(screen.getByRole('option', { name: 'Essential' })).toBeInTheDocument();
        expect(openList().queryByText(EMPTY_OPTION_TEXT)).not.toBeInTheDocument();
    });
});
