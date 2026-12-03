# Phase 2 managed localhost adapter. Both services use the selected worktrees.
.DEFAULT_GOAL := default
SFI_PREVIEW_WORKSPACE ?= $(abspath $(SFI_PREVIEW_SOURCE)/../../..)
SFI_PAIR = python3 "$(SFI_PREVIEW_SOURCE)/scripts/sfi-phase2-preview.py" --workspace "$(SFI_PREVIEW_WORKSPACE)"
.PHONY: default serve serve-current dev jekyll-serve reload refresh stop preview-status
default serve serve-current dev jekyll-serve:
	@$(SFI_PAIR) start
reload refresh:
	@$(SFI_PAIR) restart
stop:
	@$(SFI_PAIR) stop
preview-status:
	@$(SFI_PAIR) status
%:
	@$(MAKE) -C "$(SFI_PREVIEW_SOURCE)" -f Makefile "$@"
