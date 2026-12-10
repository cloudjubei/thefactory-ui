/** A run's Supervisor switch as it shows: on or off, its label and what that side means. */
export type RunSupervisorView = {
  on: boolean
  label: string
  hint: string
}

/** What a launch carries of its Supervisor switch — see `launchSupervisorMetadata`. */
export type LaunchSupervisorMetadata = { supervisor: boolean } | Record<string, never>
