import { Tooltip } from '@mui/material';
import { SelectInput, type SelectInputProps } from 'react-admin';

interface DomainFilterInputProps extends SelectInputProps {
    /** What makes a record belong to a domain, shown on hover: the filter is wider than the enforced domain */
    hint: string;
}

/**
 * The "Domain" filter of a list. The filter form turns the helper text of its inputs off,
 * so the hint is a tooltip over the select.
 */
export function DomainFilterInput({ hint, ...props }: DomainFilterInputProps) {
    return (
        <Tooltip title={hint} describeChild placement="top-start">
            <span>
                <SelectInput {...props} />
            </span>
        </Tooltip>
    );
}
