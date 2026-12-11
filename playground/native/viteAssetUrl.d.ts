/** Vite gives a `?url` import the address its bundle serves the file from. */
declare module '*?url' {
  const url: string
  export default url
}
