/**
 * Plain http addresses on localhost are allowed only while developing. Production accepts https and uploads only.
 * Modules receive this flag as a parameter, so tests can check both modes without changing the build.
 */
export const ALLOW_LOCAL_HTTP: boolean = import.meta.env.DEV
