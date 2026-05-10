const BASE_URL = 'http://10.138.135.111:8000/api';

const options = {
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
};

interface LoginParams {
  username: string;
  password: string;
}

export async function authLogin({ username, password }: LoginParams): Promise<any> {
  const response = await fetch(BASE_URL + '/login', {
    method: 'POST',
    ...options,
    body: JSON.stringify({
      username,
      password,
    }),
  });

  const data = await response.json();

  if (response.ok) {
    return data;
  } else {
    throw new Error(data.error || 'Login failed'); // use data.error
  }
}