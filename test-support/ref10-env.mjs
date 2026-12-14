export function prepareEnvironment() {
    function storage() {
        const data = new Map();

        return {
            getItem: key => data.get(key) ?? null,
            setItem: (key, value) =>
                data.set(key, String(value)),
            removeItem: key => data.delete(key),
            clear: () => data.clear()
        };
    }
    globalThis.localStorage = storage();
    globalThis.sessionStorage = storage();

    globalThis.location = {
        hostname: "localhost"
    };

    globalThis.window = {
        location: globalThis.location
    };

    globalThis.document = {
        addEventListener() {},
        querySelector() {
            return null;
        }
    };
}
