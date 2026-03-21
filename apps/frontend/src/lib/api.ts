

export const apiURL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

// --- Utils: Transformadores de formato de llaves (camelCase <-> snake_case) ---
function toCamel(str: string): string {
  return str.replace(/_([a-z])/g, (g) => g.charAt(1).toUpperCase());
}

function toSnake(str: string): string {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

function convertKeys(obj: any, converter: (s: string) => string): any {
  if (Array.isArray(obj)) {
    return obj.map(v => convertKeys(v, converter));
  } else if (obj !== null && typeof obj === 'object' && obj.constructor === Object) {
    return Object.keys(obj).reduce((result, key) => {
      // Excluir conversiones de claves especiales si fuese necesario, pero en general es seguro
      result[converter(key)] = convertKeys(obj[key], converter);
      return result;
    }, {} as any);
  }
  return obj;
}

export async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const url = `${apiURL}${endpoint}`
  
  const headers = new Headers(options?.headers)
  
  // No forzar Content-Type si el body es FormData (el navegador pone el Boundary)
  const isFormData = options?.body instanceof FormData;

  if (!isFormData && !headers.has('Content-Type') && options?.method && options.method !== 'GET') {
    headers.set('Content-Type', 'application/json')
  }

  // Interceptar el body si es JSON para pasarlo a camelCase (lo que espera Drizzle en backend)
  let body = options?.body;
  if (!isFormData && typeof body === 'string' && headers.get('Content-Type')?.includes('application/json')) {
    try {
      const parsed = JSON.parse(body);
      body = JSON.stringify(convertKeys(parsed, toCamel));
    } catch (e) {}
  }

  const response = await fetch(url, {
    ...options,
    body,
    headers,
    credentials: 'include' // Envía la cookie de sesión de Better-Auth automáticamente cross-origin
  })
  
  // Para que sea robusto contra desconexiones
  if (!response.ok) {
    let errorMsg = 'Error en la petición'
    try {
      const errorData = await response.json()
      errorMsg = errorData.error || errorData.message || errorMsg
    } catch(e) {}
    throw new Error(errorMsg)
  }
  
  // Si no hay contenido (ej: DELETE) respondemos null
  if (response.status === 204) return null as T
  
  // Transformar la respuesta del Backend (Drizzle camelCase) a snake_case (lo que espera el Frontend Vue / viejo Supabase)
  const data = await response.json();
  return convertKeys(data, toSnake) as T;
}
