/*
 * Minimal macOS launchd socket-activation wrapper for analytics-ui.
 *
 * Calls launch_activate_socket() to retrieve the listening TCP socket owned
 * by launchd, moves it to fd 3 (clearing FD_CLOEXEC), sets LISTEN_FDS=1, and
 * execs the target server (e.g. node scripts/analytics-ui/server.mjs).
 *
 * Build:
 *   clang -O2 -Wall -Wextra -o ~/.local/libexec/dbe-analytics-activate \
 *     scripts/analytics-ui/launchd-activate.c
 */
#include <fcntl.h>
#include <launch.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

int main(int argc, char **argv) {
  if (argc < 2) {
    fprintf(stderr, "usage: %s <program> [args...]\n", argv[0]);
    return 64;
  }

  const char *socket_name = getenv("LAUNCHD_SOCKET_NAME");
  if (!socket_name || !*socket_name) {
    socket_name = "Listeners";
  }

  int *fds = NULL;
  size_t cnt = 0;
  int err = launch_activate_socket(socket_name, &fds, &cnt);
  if (err != 0 || cnt < 1) {
    fprintf(
      stderr,
      "launch_activate_socket(%s) failed: %s (%d)\n",
      socket_name,
      strerror(err),
      err
    );
    return 1;
  }

  int listen_fd = fds[0];
  if (listen_fd != 3) {
    if (dup2(listen_fd, 3) < 0) {
      perror("dup2");
      free(fds);
      return 1;
    }
    if (listen_fd > 2) {
      close(listen_fd);
    }
  }

  int flags = fcntl(3, F_GETFD);
  if (flags >= 0) {
    fcntl(3, F_SETFD, flags & ~FD_CLOEXEC);
  }

  for (size_t i = 1; i < cnt; i++) {
    if (fds[i] > 3) {
      close(fds[i]);
    }
  }
  free(fds);

  setenv("LISTEN_FDS", "1", 1);
  execv(argv[1], &argv[1]);
  perror("execv");
  return 127;
}
