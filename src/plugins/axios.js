import axios from 'axios'

const API_BASE = 'https://web.academyims.com/api/'

// Institute the visitor picked on a website that has more than one.
const INSTITUTE_KEY = 'eims_institute_id'

export function getSelectedInstitute() {
    try {
        return localStorage.getItem(INSTITUTE_KEY)
    } catch {
        return null
    }
}

export function setSelectedInstitute(id) {
    try {
        if (id) localStorage.setItem(INSTITUTE_KEY, id)
        else localStorage.removeItem(INSTITUTE_KEY)
    } catch {
        // storage blocked - the website default is shown
    }
}

const instance = axios.create({
    baseURL: API_BASE,
    headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
    },
    withCredentials: false
})

instance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token')
        if (token) {
            config.headers = config.headers || {}
            config.headers.Authorization = `Bearer ${token}`
        }
        // Every call carries the chosen institute; the backend ignores it
        // unless that institute is mapped to this website.
        const institute = getSelectedInstitute()
        if (institute) {
            config.params = { ...(config.params || {}), eims_institute_id: institute }
        }
        config.withCredentials = false
        return config
    },
    (error) => Promise.reject(error)
)

// Optional interceptors
instance.interceptors.response.use(
    (response) => response,
    (error) => {
        console.error('API Error:', error)
        return Promise.reject(error)
    }
)

export default instance
