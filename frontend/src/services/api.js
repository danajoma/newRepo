const API_URL = "http://localhost:3000";

async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem("token");
    console.log("TOKEN:", token);

    const headers = {
        ...(token && {
            Authorization: `Bearer ${token}`
        }),
        ...options.headers
    };

    // إذا البيانات مش FormData، ابعثها كـ JSON
    if (
        options.body &&
        !(options.body instanceof FormData)
    ) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.message ||
            data.error ||
            "Something went wrong"
        );
    }

    return data;
}


export const api = {

    get: (endpoint) =>
        apiRequest(endpoint),

    post: (endpoint, body) =>
        apiRequest(endpoint, {
            method: "POST",
            body:
                body instanceof FormData
                    ? body
                    : JSON.stringify(body)
        }),

    put: (endpoint, body) =>
        apiRequest(endpoint, {
            method: "PUT",
            body:
                body instanceof FormData
                    ? body
                    : JSON.stringify(body)
        }),

    patch: (endpoint, body) =>
        apiRequest(endpoint, {
            method: "PATCH",
            body:
                body instanceof FormData
                    ? body
                    : JSON.stringify(body)
        }),

    delete: (endpoint) =>
        apiRequest(endpoint, {
            method: "DELETE"
        })

};