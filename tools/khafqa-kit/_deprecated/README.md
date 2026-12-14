# _deprecated

`pub_one*.py` (4 files) lived in the kit root until 14 Dec 2026. They are copies of the old
one-shot publisher. **Do not run them.** Main's security review (14 Dec 10:36) found the old
generation of these files carried a hard-coded vault path belonging to another desk, so a desk
running one would publish on a writer credential that was not its own.

The current kit takes the vault folder from `KH_VAULT` and nothing else. If you are looking for
the publisher, use `kh_publish.py` (v1.1.37) or `rest_publish.py` (2.7.12), both draft by default.
