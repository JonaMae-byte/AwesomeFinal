export const registerUser = async (data) => {
  try {

    const response = await fetch("http://YOUR_IP_ADDRESS:8000/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    return result;

  } catch (error) {
    throw error;
  }
};