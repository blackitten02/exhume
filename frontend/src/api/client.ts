// In development the Vite app runs on 5173 and Spring Boot on 8080.
// In the single-container deployment, the frontend and API share one origin.
export const API_BASE_URL = import.meta.env.DEV ? 'http://localhost:8080' : ''
