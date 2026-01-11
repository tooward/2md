#!/usr/bin/env python
# SPDX-FileCopyrightText: 2024-present Adam Fourney <adamfo@microsoft.com>
#
# SPDX-License-Identifier: MIT
"""Entry point wrapper for PyInstaller to avoid relative import issues."""
import sys
from markitdown.__main__ import main

if __name__ == "__main__":
    sys.exit(main())
