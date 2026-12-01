// JSON contracts audited against backend Java DTOs. Dates are ISO strings.
export interface AuthRequestDTO {
  username: string;
  password: string;
}

export interface AuthResponseDTO {
  token: string;
  username: string;
  rol: string;
}
