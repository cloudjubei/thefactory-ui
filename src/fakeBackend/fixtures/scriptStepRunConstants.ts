/** The label the host files a script step's recording under. */
export const FAKE_SCRIPT_RECORDING_LABEL = 'Recording of the script'

/** The label the host files a script step's log under. */
export const FAKE_SCRIPT_LOG_LABEL = 'Step log'

/** The label the host files the screenshot of where a script stopped under. */
export const FAKE_SCRIPT_STOPPED_SCREENSHOT_LABEL = 'Where the script stopped'

/** The step log kind of the line saying where a carried-on attempt resumed. */
export const FAKE_SCRIPT_LOG_RESUMED_KIND = 'resumed'

/** What an attempt the overseer restarted under is closed with. */
export const FAKE_SCRIPT_RESTARTED_SUMMARY =
  'Interrupted — the overseer restarted while this step was running; resumed after the restart.'

/** A label of what a carried-on attempt files, naming its segment of the step. */
export const FAKE_SCRIPT_SEGMENT_LABEL = (label: string, segment: number): string =>
  `${label}, segment ${segment} (resumed)`
