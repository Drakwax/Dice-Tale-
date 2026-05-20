import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
  headers: { "Content-Type": "application/json" },
});

export const generateStory = async (dice, size) => {
  const { data } = await api.post("/stories/generate", { dice, size });
  return data;
};

export const saveStory = async (story) => {
  const { data } = await api.post("/stories", story);
  return data;
};

export const listStories = async () => {
  const { data } = await api.get("/stories");
  return data;
};

export const deleteStory = async (id) => {
  const { data } = await api.delete(`/stories/${id}`);
  return data;
};

export const getStory = async (id) => {
  const { data } = await api.get(`/stories/${id}`);
  return data;
};
