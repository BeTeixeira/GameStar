"""Gera o SQL que troca a senha de uma conta, para rodar no SQL Editor do Supabase.

Uso (no PowerShell, dentro de backend/):
    python scripts/reset_password.py caudobruski@gmail.com

Pede a senha nova sem mostrar o que você digita e imprime um UPDATE com o hash
bcrypt (igual ao cadastro da API). A senha em si não aparece em lugar nenhum.
"""

import getpass
import sys

import bcrypt


def main(email: str) -> None:
    new_password = getpass.getpass("Senha nova da conta (min. 8): ")
    if len(new_password) < 8:
        sys.exit("A senha precisa ter pelo menos 8 caracteres (o app exige).")
    if getpass.getpass("Repita a senha nova: ") != new_password:
        sys.exit("As senhas não conferem. Nada foi gerado.")

    hashed = bcrypt.hashpw(new_password.encode(), bcrypt.gensalt()).decode()
    safe_email = email.replace("'", "''")
    print("\nCole no SQL Editor do Supabase e clique em Run:\n")
    print(f"UPDATE users SET hashed_password = '{hashed}' WHERE email = '{safe_email}';")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
