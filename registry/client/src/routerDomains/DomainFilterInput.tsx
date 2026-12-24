import { Tooltip } from '@mui/material';
import { useRef, useState, type SyntheticEvent } from 'react';
import { SelectInput, type SelectInputProps } from 'react-admin';

interface DomainFilterInputProps extends SelectInputProps {
    /** What makes a record belong to a domain, shown on hover: the filter is wider than the enforced domain */
    hint: string;
}

/**
 * The "Domain" filter of a list. The filter form turns the helper text of its inputs off,
 * so the hint is a tooltip over the select. It hides while the list is open, or it would cover the options.
 */
export function DomainFilterInput({ hint, ...props }: DomainFilterInputProps) {
    const anchor = useRef<HTMLSpanElement>(null);
    const [isHintOpen, setIsHintOpen] = useState(false);
    const [isListOpen, setIsListOpen] = useState(false);

    function openHint({ target, nativeEvent }: SyntheticEvent) {
        // React also passes on the events of the list, which is rendered outside of the select
        const isFromList = !anchor.current?.contains(target as Node);
        // The select gets the focus back when the list closes
        const previousFocus = nativeEvent instanceof FocusEvent ? (nativeEvent.relatedTarget as Element | null) : null;

        if (!isFromList && !previousFocus?.closest('[role="listbox"]')) {
            setIsHintOpen(true);
        }
    }

    function openList() {
        setIsHintOpen(false);
        setIsListOpen(true);
    }

    return (
        <Tooltip
            title={hint}
            describeChild
            placement="top-start"
            open={isHintOpen && !isListOpen}
            onOpen={openHint}
            onClose={() => setIsHintOpen(false)}
        >
            <span ref={anchor}>
                <SelectInput
                    emptyText="Any domain"
                    slotProps={{ select: { onOpen: openList, onClose: () => setIsListOpen(false) } }}
                    {...props}
                />
            </span>
        </Tooltip>
    );
}
