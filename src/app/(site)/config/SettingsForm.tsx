"use client";
import { EDITOR_THEMES, DEFAULT_SETTINGS, updateSettings, useSettings, type EditorTheme } from "@/lib/client/store";
import { parseVimrc } from "@/lib/client/vimrc";
import { useTranslations } from "next-intl";

export function SettingsForm() {
  const t = useTranslations("settings");
  const code = (chunks: React.ReactNode) => <code>{chunks}</code>;
  const [s] = useSettings();
  const vimrcErrors = parseVimrc(s.vimrc).errors;

  return (
    <form className="settings" onSubmit={(e) => e.preventDefault()}>
      <fieldset className="fieldset98">
        <legend>{t("editor")}</legend>
        <label className="check98">
          <input type="checkbox" checked={s.vim} onChange={(e) => updateSettings({ vim: e.target.checked })} /> {t("vimMode")}
        </label>
        <label className="field-row">
          <span>{t("editorTheme")}</span>
          <select className="select98" value={s.editorTheme} onChange={(e) => updateSettings({ editorTheme: e.target.value as EditorTheme })}>
            {EDITOR_THEMES.map((th) => (
              <option key={th.id} value={th.id}>
                {t(`themes.${th.id}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="field-row">
          <span>{t("fontSize")}</span>
          <select className="select98" value={s.fontSize} onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })}>
            {[12, 13, 14, 15, 16, 18, 20, 22].map((n) => (
              <option key={n} value={n}>
                {n}px
              </option>
            ))}
          </select>
        </label>
        <label className="block" htmlFor="vimrc">
          {t("vimrc")}
        </label>
        <textarea
          id="vimrc"
          className="stdin98"
          rows={6}
          spellCheck={false}
          value={s.vimrc}
          onChange={(e) => updateSettings({ vimrc: e.target.value })}
          aria-describedby="vimrc-help"
        />
        <p id="vimrc-help" className="dim small">
          {t.rich("vimrcHelp", { code })}
        </p>
        {vimrcErrors.map((e) => (
          <p key={e} className="out-warn">
            (!) {e}
          </p>
        ))}
      </fieldset>

      <fieldset className="fieldset98">
        <legend>{t("compiler")}</legend>
        <p className="dim small">
          {t.rich("flagsHelp", { code })}
        </p>
        <label className="field-row">
          <span>gcc</span>
          <input className="input98" value={s.flags.c} onChange={(e) => updateSettings({ flags: { ...s.flags, c: e.target.value } })} />
        </label>
        <label className="field-row">
          <span>g++</span>
          <input className="input98" value={s.flags.cpp} onChange={(e) => updateSettings({ flags: { ...s.flags, cpp: e.target.value } })} />
        </label>
      </fieldset>

      <fieldset className="fieldset98">
        <legend>{t("visual")}</legend>
        <label className="check98">
          <input type="checkbox" checked={s.sanity} onChange={(e) => updateSettings({ sanity: e.target.checked })} /> {t("lessMotion")}
        </label>
        <label className="check98">
          <input type="checkbox" checked={s.starTrail} onChange={(e) => updateSettings({ starTrail: e.target.checked })} /> {t("starTrail")}
        </label>
      </fieldset>

      <button type="button" className="btn98" onClick={() => updateSettings(DEFAULT_SETTINGS)}>
        {t("restore")}
      </button>
    </form>
  );
}
