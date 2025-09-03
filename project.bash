#!/usr/bin/env bash
# Project Management CLI tool: Django (backend) + React (frontend)
# Works on macOS/Linux, and Git Bash on Windows.

# ===========================
# Paths
# ===========================
backend_app_dir() { echo "$1/backend/app"; }
backend_dir()     { echo "$1/backend"; }
frontend_dir()    { echo "$1/frontend"; }

# ===========================
# Colors (only if TTY)
# ===========================
if [ -t 1 ]; then
  GREEN="\033[1;32m"; YELLOW="\033[1;33m"; RED="\033[1;31m"; RESET="\033[0m"
else
  GREEN=""; YELLOW=""; RED=""; RESET=""
fi

# ===========================
# Banner
# ===========================
banner() {
  echo -e "${YELLOW}----------------------------------------------${RESET}"
  echo -e "${YELLOW}Project Management CLI Tool for Django + React${RESET}"
  echo -e "${YELLOW}----------------------------------------------${RESET}"
}

# ===========================
# Helpers
# ===========================
log_success() { echo -e "${GREEN}✔ $1${RESET}"; }
log_info()    { echo -e "${YELLOW}$1${RESET}"; }
log_error()   { echo -e "${RED}$1${RESET}"; }

ensure_cmd() {
  if ! command -v "$1" >/dev/null 2>&1; then
    log_error "Required command '$1' not found."
    exit 1
  fi
}

with_dir() { # with_dir <path> <command...>
  local target="$1"; shift
  if [ ! -d "$target" ]; then
    log_error "Directory not found: $target"
    return 1
  fi
  pushd "$target" >/dev/null
  # shellcheck disable=SC2068
  "$@" || { popd >/dev/null; return 1; }
  popd >/dev/null
}

detect_root() {
  git rev-parse --show-toplevel 2>/dev/null || pwd
}

# ===========================
# Virtual Environment
# ===========================
activate() {
  local backend_dir="$1"
  local venv_path=""

  # Prefer POSIX-style virtualenv first (macOS/Linux), then Windows (Git Bash)
  if   [ -f "$backend_dir/venv/bin/activate" ];   then venv_path="$backend_dir/venv/bin/activate"
  elif [ -f "$backend_dir/env/bin/activate" ];    then venv_path="$backend_dir/env/bin/activate"
  elif [ -f "$backend_dir/venv/Scripts/activate" ]; then venv_path="$backend_dir/venv/Scripts/activate"
  elif [ -f "$backend_dir/env/Scripts/activate" ];  then venv_path="$backend_dir/env/Scripts/activate"
  fi

  if [ -z "$venv_path" ]; then
    log_info "No virtual environment found in $backend_dir. Creating one at $backend_dir/venv ..."
    # Prefer python3, then python
    if command -v python3 >/dev/null 2>&1; then
      python3 -m venv "$backend_dir/venv"
    else
      ensure_cmd python
      python -m venv "$backend_dir/venv"
    fi
    # Try again
    if   [ -f "$backend_dir/venv/bin/activate" ]; then venv_path="$backend_dir/venv/bin/activate"
    elif [ -f "$backend_dir/venv/Scripts/activate" ]; then venv_path="$backend_dir/venv/Scripts/activate"
    fi
  fi

  if [ -n "$venv_path" ]; then
    # shellcheck disable=SC1090
    source "$venv_path"
    log_success "Virtual environment activated ($venv_path)"
  else
    log_error "Failed to locate or create a virtual environment in $backend_dir"
    return 1
  fi
}

deactivate_venv() {
  if type deactivate >/dev/null 2>&1; then
    deactivate
    log_success "Virtual environment deactivated"
  else
    log_info "No active virtual environment to deactivate"
  fi
}

# ===========================
# Install Dependencies
# ===========================
install_backend() {
  local root="$1"
  local bapp; bapp="$(backend_app_dir "$root")"
  local bdir; bdir="$(backend_dir "$root")"

  if [ -f "$bapp/requirements.txt" ]; then
    activate "$bdir" || return 1
    with_dir "$bapp" \
      sh -c '
        ensure_cmd() { command -v "$1" >/dev/null 2>&1 || { echo "Missing $1"; exit 1; }; }
        # Prefer python from venv
        ensure_cmd python
        python -m pip install --upgrade pip >/dev/null
        python -m pip install -r requirements.txt
      '
    log_success "Backend dependencies installed"
  else
    log_error "No requirements.txt found in backend/app"
    return 1
  fi
}

install_frontend() {
  local root="$1"
  local fdir; fdir="$(frontend_dir "$root")"

  if [ -f "$fdir/package.json" ]; then
    ensure_cmd npm
    if [ -f "$fdir/package-lock.json" ]; then
      with_dir "$fdir" npm ci
    else
      with_dir "$fdir" npm install
    fi
    log_success "Frontend dependencies installed"
  else
    log_error "No package.json found in frontend/"
    return 1
  fi
}

install_all() {
  local root="$1"
  install_backend "$root"
  install_frontend "$root"
}

freeze_requirements() {
  local root="$1"
  local bapp; bapp="$(backend_app_dir "$root")"
  local bdir; bdir="$(backend_dir "$root")"

  activate "$bdir" || return 1
  with_dir "$bapp" sh -c 'python -m pip freeze > requirements.txt'
  log_success "Dependencies frozen to backend/app/requirements.txt"
}

# ==============================
# Navigation (read-only helpers)
# ==============================
go_backend() {
  local root="$1"
  local bapp; bapp="$(backend_app_dir "$root")"
  if [ -d "$bapp" ]; then
    cd $bapp
    log_success "Backend folder exists ($bapp)"
    activate "$(backend_dir "$root")"
  else
    log_error "backend/app folder not found"
    return 1
  fi
}

go_frontend() {
  local root="$1"
  local fdir; fdir="$(frontend_dir "$root")"
  if [ -d "$fdir" ]; then
    cd $fdir
    log_success "Frontend folder exists ($fdir)"
  else
    log_error "frontend folder not found"
    return 1
  fi
}

go_root() {
  local root="$1"
  if [ -d "$root" ]; then
    cd $root
    log_success "Project root: $root"
  else
    log_error "Root not found: $root"
    return 1
  fi
}

# ===========================
# Run Servers
# ===========================
run_backend() {
  local root="$1"
  local port="${2:-8000}"
  local bapp; bapp="$(backend_app_dir "$root")"
  local bdir; bdir="$(backend_dir "$root")"

  activate "$bdir" || return 1
  ensure_cmd python
  [ -f "$bapp/manage.py" ] || { log_error "manage.py not found in backend/app"; return 1; }

  with_dir "$bapp" python manage.py runserver "127.0.0.1:${port}"
}

run_frontend() {
  local root="$1"
  local fdir; fdir="$(frontend_dir "$root")"
  ensure_cmd npm
  [ -f "$fdir/package.json" ] || { log_error "package.json not found in frontend/"; return 1; }

  with_dir "$fdir" npm run dev
}

# ===========================
# Build Frontend
# ===========================
react_build() {
  local root="$1"
  local fdir; fdir="$(frontend_dir "$root")"
  ensure_cmd npm
  [ -f "$fdir/package.json" ] || { log_error "package.json not found in frontend/"; return 1; }

  with_dir "$fdir" npm run build
  log_success "Frontend build completed"
}

# ===========================
# Usage
# ===========================
usage() {
  cat <<EOF
Usage: project [options]

  -i,  --install           Install ALL dependencies (backend + frontend)
       --install-backend   Install backend Python dependencies
       --install-frontend  Install frontend npm dependencies

  -b,  --backend           Check backend/app & activate venv
  -f,  --frontend          Check frontend folder
  -r,  --root              Show project root
  -a,  --activate          Activate Python virtual environment
  -d,  --deactivate        Deactivate Python virtual environment
  -fz, --freeze            Freeze deps to backend/app/requirements.txt

  -rb, --run-backend [p]   Start Django backend (default port 8000)
  -rf, --run-frontend      Start React frontend dev server
  -br, --build-react       Build React project
  -h,  --help              Show this help

Notes:
- Root is auto-detected via 'git rev-parse' or falls back to current directory.
- Virtualenv is created automatically at backend/venv if missing.
EOF
}

# ===========================
# Main entry point
# ===========================
project() {
  local root
  root="$(detect_root)"

  if [ $# -eq 0 ]; then
    banner   
    usage
    return 0
  fi

  while [[ $# -gt 0 ]]; do
    case "$1" in
      -i|--install)             install_all "$root" ;;
          --install-backend)    install_backend "$root" ;;
          --install-frontend)   install_frontend "$root" ;;
      -b|--backend)             go_backend "$root" ;;
      -f|--frontend)            go_frontend "$root" ;;
      -r|--root)                go_root "$root" ;;
      -a|--activate)            activate "$(backend_dir "$root")" ;;
      -d|--deactivate)          deactivate_venv ;;
      -fz|--freeze)             freeze_requirements "$root" ;;
      -rb|--run-backend)        shift; run_backend "$root" "${1:-8000}"; set -- "$@" ;;
      -rf|--run-frontend)       run_frontend "$root" ;;
      -br|--build-react)        react_build "$root" ;;
      -h|--help)                banner; usage; return 0 ;;
      *)                        log_error "Unknown option: $1"; usage;;
    esac
    shift || true
  done
}

# Allow direct execution: ./project.sh ...
project "$@"
