import { defaultDarkTheme, defaultLightTheme, type RaThemeOptions } from 'react-admin';

/** The label of the option that clears a select. react-admin leaves it blank, which does not look like a choice */
export const EMPTY_OPTION_TEXT = 'Not selected';

/** How far the text of a select with a label is below the middle of the field: (21px - 4px) / 2 */
const SELECT_TEXT_OFFSET = '8.5px';

function withInputDefaults(theme: RaThemeOptions): RaThemeOptions {
    return {
        ...theme,
        components: {
            ...theme.components,
            RaSelectInput: {
                defaultProps: {
                    emptyText: EMPTY_OPTION_TEXT,
                    // The closed select shows that text too, and its label has to stay above it
                    slotProps: { select: { displayEmpty: true }, inputLabel: { shrink: true } },
                },
                styleOverrides: {
                    root: {
                        // Puts the caret and the clear button on the line of the text, not in the middle of the field
                        '& .MuiFilledInput-root:not(.MuiInputBase-hiddenLabel)': {
                            '& .MuiSelect-icon, & .MuiInputAdornment-positionEnd': { marginTop: SELECT_TEXT_OFFSET },
                        },
                    },
                },
            },
        },
    };
}

export const lightTheme = withInputDefaults(defaultLightTheme);
export const darkTheme = withInputDefaults(defaultDarkTheme);
