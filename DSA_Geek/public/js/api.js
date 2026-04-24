const API = {
  baseUrl: "",
  tokenKey: "dsaGeekToken",
  userKey: "dsaGeekUser"
};

const getToken = () => localStorage.getItem(API.tokenKey);

const getStoredUser = () => {
  try {
    const raw = localStorage.getItem(API.userKey);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    clearSession();
    return null;
  }
};

const setSession = (token, user) => {
  localStorage.setItem(API.tokenKey, token);
  localStorage.setItem(API.userKey, JSON.stringify(user));
};

const clearSession = () => {
  localStorage.removeItem(API.tokenKey);
  localStorage.removeItem(API.userKey);
};

const apiRequest = async (path, options = {}) => {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {})
  };

  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API.baseUrl}${path}`, {
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};
