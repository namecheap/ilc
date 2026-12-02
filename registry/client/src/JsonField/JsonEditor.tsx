import { Box, GlobalStyles, useTheme, type Theme } from '@mui/material';
import JSONEditor from 'jsoneditor';
import 'jsoneditor/dist/jsoneditor.css';
// Registers itself in the Ace editor that jsoneditor brings, so it has to come after it
import 'ace-builds/src-noconflict/theme-chaos';
import jsonWorkerUrl from 'ace-builds/src-noconflict/worker-json?url';
import { useEffect, useRef } from 'react';

// The Ace editor that jsoneditor brings; it is a global
declare const ace: typeof import('ace-builds');

// jsoneditor carries the syntax checker of Ace as a data: URL, which the content security policy of the admin UI
// does not let run as a script. The same checker is loaded as a file of the app instead.
ace.config.setModuleUrl('ace/mode/json_worker', jsonWorkerUrl);

// jsoneditor ships only a light theme for its code editor
const LIGHT_CODE_THEME = 'ace/theme/jsoneditor';
const DARK_CODE_THEME = 'ace/theme/chaos';

/**
 * The dark look of what jsoneditor draws itself: the frame around the code editor, and the tree.
 * It has no theme for those, only its stylesheet to override.
 */
function darkStyles(theme: Theme) {
    const { palette } = theme;
    const bar = { backgroundColor: palette.grey[900], borderColor: palette.divider, color: palette.text.secondary };

    return theme.applyStyles('dark', {
        '& .jsoneditor': { borderColor: palette.divider },
        // What the light theme of jsoneditor gives the code editor beside its colours
        '& .ace_editor': {
            minHeight: 150,
            lineHeight: 1.3,
            fontFamily: 'consolas, menlo, monaco, "Ubuntu Mono", "source-code-pro", monospace',
        },
        '& .jsoneditor-menu, & .jsoneditor-statusbar, & .jsoneditor-navigation-bar': bar,
        '& .jsoneditor-menu a.jsoneditor-poweredBy': { color: palette.text.secondary },
        '& .jsoneditor-tree': { backgroundColor: palette.background.paper },
        '& .jsoneditor-field, & .jsoneditor-value': { color: palette.text.primary },
        '& .jsoneditor-readonly, & td.jsoneditor-separator, & .jsoneditor-value.jsoneditor-object, & .jsoneditor-value.jsoneditor-array':
            { color: palette.text.secondary },
        '& .jsoneditor-value.jsoneditor-string': { color: palette.success.light },
        '& .jsoneditor-value.jsoneditor-number': { color: palette.error.light },
        '& .jsoneditor-value.jsoneditor-boolean': { color: palette.warning.light },
        '& .jsoneditor-value.jsoneditor-null': { color: palette.info.light },
        '& .jsoneditor-search .jsoneditor-frame': { backgroundColor: palette.grey[800] },
        '& .jsoneditor-search input': { color: palette.text.primary },
        '& tr.jsoneditor-highlight, & tr.jsoneditor-selected, & .jsoneditor-field.jsoneditor-highlight, & .jsoneditor-value.jsoneditor-highlight':
            { backgroundColor: palette.action.selected, borderColor: 'transparent' },
        // The expand arrows and the search buttons are dark images
        '& .jsoneditor-tree button.jsoneditor-button, & .jsoneditor-search button': { filter: 'invert(1)' },
    });
}

/**
 * jsoneditor attaches its sort and transform dialogs to the page, outside the editor, and they are light only.
 * Inverted, with the hues turned back, they are dark.
 */
function darkModalStyles(theme: Theme) {
    return theme.applyStyles('dark', { '.jsoneditor-modal': { filter: 'invert(0.88) hue-rotate(180deg)' } });
}

// The editor starts compact and grows with its content once the user edits it
const INITIAL_MAX_LINES = 15;
const EDITED_MAX_LINES = 10000;

interface JsonEditorProps {
    /** "code" is the Ace text editor, "view" is a read-only tree */
    mode: 'code' | 'view';
    /** Any JSON value, nothing is shown as an empty object */
    value: unknown;
    /** Gets every valid JSON value the user enters, and null for an empty editor */
    onChange?: (value: unknown) => void;
}

/** Only the "code" mode has an Ace editor, whatever the typings say */
function setMaxLines(editor: JSONEditor, maxLines: number) {
    const aceEditor: JSONEditor['aceEditor'] | undefined = editor.aceEditor;
    aceEditor?.setOptions({ maxLines });
}

function isSameJson(a: unknown, b: unknown) {
    return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/**
 * React wrapper of https://github.com/josdejong/jsoneditor
 */
export function JsonEditor({ mode, value, onChange }: JsonEditorProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const editorRef = useRef<JSONEditor | null>(null);
    const onChangeRef = useRef(onChange);
    useEffect(() => {
        onChangeRef.current = onChange;
    });
    // The value the editor holds: the one it was given, or the one it reported last
    const shownValueRef = useRef(value);
    const isDark = useTheme().palette.mode === 'dark';

    useEffect(() => {
        function report(json: unknown) {
            shownValueRef.current = json;
            onChangeRef.current?.(json);
        }

        const editor = new JSONEditor(
            containerRef.current!,
            {
                mode,
                theme: isDark ? DARK_CODE_THEME : LIGHT_CODE_THEME,
                onChange() {
                    setMaxLines(editor, EDITED_MAX_LINES);

                    if (editor.getText() === '') {
                        report(null);
                        return;
                    }

                    try {
                        report(editor.get());
                    } catch {
                        // The text is not valid JSON yet, the user is typing
                    }
                },
            },
            shownValueRef.current ?? {},
        );
        setMaxLines(editor, INITIAL_MAX_LINES);
        editorRef.current = editor;

        return () => {
            editor.destroy();
            editorRef.current = null;
        };
        // The editor takes its theme only when it is built
    }, [mode, isDark]);

    // Follows a value that changes from outside, such as a record that is fetched again. A value the editor
    // reported itself comes back as a copy, and is left alone so that the text the user types is not rewritten
    useEffect(() => {
        if (editorRef.current && !isSameJson(value, shownValueRef.current)) {
            shownValueRef.current = value;
            editorRef.current.update(value ?? {});
        }
    }, [value]);

    return (
        <>
            <GlobalStyles styles={darkModalStyles} />
            <Box ref={containerRef} sx={darkStyles} />
        </>
    );
}
