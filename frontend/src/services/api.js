import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Send the login token with every request
api.interceptors.request.use((config) => {
    const token = localStorage.getItem("cc_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

export const errorMessage = (error, fallback = "Something went wrong. Please try again.") =>
    error?.response?.data?.message || fallback;

export const errorCode = (error) => error?.response?.data?.code;

export const getNeeds = (params = {}) =>
    api.get("/needs", { params });

export const getNeed = (id) =>
    api.get(`/needs/${id}`);

// Downloads a CSV file from an admin export endpoint
export async function downloadCsv(path, params, filename) {
    const response = await api.get(path, { params, responseType: "blob" });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

export default api;
