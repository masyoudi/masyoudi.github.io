export default defineAppConfig({
  ui: {
    colors: {
      primary: 'primary',
      secondary: 'secondary',
      info: 'info',
      success: 'success',
      warning: 'warning',
      danger: 'danger',
      error: 'danger',
      neutral: 'slate'
    },
    icons: {
      arrowDown: 'ph:arrow-down-bold',
      arrowLeft: 'ph:arrow-left-bold',
      arrowRight: 'ph:arrow-right-bold',
      arrowUp: 'ph:arrow-up-bold',
      caution: 'ph:warning-circle-bold',
      check: 'ph:check-bold',
      chevronDoubleLeft: 'ph:caret-double-left-bold',
      chevronDoubleRight: 'ph:caret-double-right-bold',
      chevronDown: 'ph:caret-down-bold',
      chevronLeft: 'ph:caret-left-bold',
      chevronRight: 'ph:caret-right-bold',
      chevronUp: 'ph:caret-up-bold',
      close: 'ph:x-bold',
      copy: 'ph:copy-simple-bold',
      copyCheck: 'ph:check-square-offset-bold',
      dark: 'ph:moon-bold',
      drag: 'ph:dots-six-vertical-bold',
      ellipsis: 'ph:dots-three-bold',
      error: 'ph:x-circle-bold',
      external: 'ph:arrow-up-right-bold',
      eye: 'ph:eye-bold',
      eyeOff: 'ph:eye-closed-bold',
      file: 'ph:file-bold',
      folder: 'ph:folder-simple-bold',
      folderOpen: 'ph:folder-open-bold',
      hash: 'ph:hash-bold',
      info: 'ph:info-bold',
      light: 'ph:sun-bold',
      loading: 'ph:spinner-bold',
      menu: 'ph:list-bold',
      minus: 'ph:minus-bold',
      panelClose: 'ph:caret-line-left-bold',
      panelOpen: 'ph:caret-line-right-bold',
      plus: 'ph:plus-bold',
      reload: 'ph:arrow-counter-clockwise-bold',
      search: 'ph:magnifying-glass-bold',
      stop: 'ph:square-bold',
      star: 'ph:star-bold',
      success: 'ph:check-circle-bold',
      system: 'ph:monitor-bold',
      tip: 'ph:lightbulb-bold',
      upload: 'ph:upload-simple-bold',
      warning: 'ph:warning-bold'
    },
    button: {
      compoundVariants: [
        {
          variant: 'outline',
          color: 'error',
          class: 'ring-(--ui-error)'
        },
        {
          color: ['primary', 'secondary', 'success', 'warning', 'error', 'danger'],
          variant: ['solid'],
          class: 'dark:text-default'
        }
      ],
      defaultVariants: {
        size: 'lg'
      }
    },
    card: {
      slots: {
        root: 'rounded-xl'
      },
      compoundVariants: [
        {
          variant: 'outline',
          class: {
            root: 'glass-panel bg-(--glass-bg-panel) ring-0 border border-(--glass-border-outer)'
          }
        }
      ]
    },
    checkbox: {
      defaultVariants: {
        size: 'lg'
      }
    },
    accordion: {
      slots: {
        item: 'border-b border-default/80 last:border-b-0',
        trigger: 'min-h-11 py-3.5 text-highlighted hover:text-primary dark:hover:text-primary-300 transition-colors',
        body: 'text-toned leading-relaxed pb-4'
      }
    },
    formField: {
      slots: {
        error: 'mt-0.5 text-xs form-field-error'
      }
    },
    fileUpload: {
      slots: {
        // Same glass system as cards so dropzones feel integrated into the frosted canvas.
        base: 'rounded-xl border-accented glass-panel bg-(--glass-bg-panel) border-dashed transition-colors hover:border-primary/60',
        description: 'text-toned mt-1'
      }
    },
    modal: {
      compoundVariants: [
        {
          overlay: true,
          class: {
            content: 'bg-default ring-1 ring-default shadow-xl rounded-xl',
            overlay: 'bg-slate-950/25 dark:bg-slate-950/55 backdrop-blur-md'
          }
        }
      ]
    },
    popover: {
      slots: {
        content: 'bg-default ring-1 ring-default shadow-lg rounded-xl'
      }
    },
    input: {
      slots: {
        base: 'bg-default placeholder:text-muted'
      },
      variants: {
        variant: {
          outline: 'bg-default focus-visible:ring-2'
        }
      },
      compoundVariants: [
        {
          variant: 'outline',
          class: 'bg-default focus-visible:ring-2'
        }
      ],
      defaultVariants: {
        size: 'lg'
      }
    },
    select: {
      slots: {
        base: 'bg-default placeholder:text-muted',
        content: 'bg-default ring-1 ring-default shadow-lg rounded-lg'
      },
      variants: {
        variant: {
          outline: 'bg-default hover:bg-elevated'
        }
      },
      defaultVariants: {
        size: 'lg'
      }
    },
    radioGroup: {
      slots: {
        base: 'focus-visible:outline-1 border border-accented ring-0'
      },
      variants: {
        color: {
          primary: {
            indicator: 'after:bg-(--ui-primary) bg-default'
          },
          secondary: {
            indicator: 'after:bg-(--ui-secondary) bg-default'
          },
          success: {
            indicator: 'after:bg-(--ui-success) bg-default'
          },
          info: {
            indicator: 'after:bg-(--ui-info) bg-default'
          },
          warning: {
            indicator: 'after:bg-(--ui-warning) bg-default'
          },
          error: {
            indicator: 'after:bg-(--ui-error) bg-default'
          },
          neutral: {
            indicator: 'after:bg-(--ui-neutral) bg-default'
          }
        },
        size: {
          xs: {
            indicator: 'after:size-2'
          },
          sm: {
            indicator: 'after:size-2'
          },
          md: {
            indicator: 'after:size-2.5'
          },
          lg: {
            indicator: 'after:size-3'
          },
          xl: {
            indicator: 'after:size-3'
          }
        }
      }
    },
    textarea: {
      slots: {
        base: 'bg-default placeholder:text-muted'
      },
      compoundVariants: [
        {
          class: 'bg-default focus-visible:ring-2'
        }
      ]
    }
  }
});
