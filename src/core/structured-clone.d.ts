/** Core typechecks without the DOM lib. Browsers and Node both provide this. */
declare function structuredClone<T>(value: T): T
