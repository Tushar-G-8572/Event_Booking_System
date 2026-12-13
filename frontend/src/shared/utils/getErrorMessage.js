export function getErrorMessage(error, fallback = "Something went wrong") {
  const data = error?.response?.data;
  if (typeof data?.error?.message === "string" && data.error.message.trim()) {
    return data.error.message;
  }
  if (typeof data?.message === "string" && data.message.trim()) {
    return data.message;
  }
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const firstMsg = data.errors[0]?.msg;
    if (typeof firstMsg === "string" && firstMsg.trim()) {
      return firstMsg;
    }
  }
  if (typeof error?.message === "string" && error.message.trim()) {
    return error.message;
  }
  return fallback;
}
