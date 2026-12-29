import React, { useEffect, useMemo, useRef } from "react";
import { StatusBar, DeviceEventEmitter, NativeModules } from "react-native";

import { NavigationContainer, DefaultTheme } from "@react-navigation/native";
import DrawerNavigator from "../navigators/DrawerNavigator";

import { useAtomValue } from "jotai";
import { activeThemeAtom, selectedLocaleAtom } from "../helpers/jotai/atoms";

import { readImportedJSON } from "../db/fileSystem/fsRead";
import { importJSON } from "../db/fileSystem/fsWrite";

const AppWrapper = () => {

  const activeTheme = useAtomValue(activeThemeAtom);
  const selectedLocale = useAtomValue(selectedLocaleAtom);

  const navigatorTheme = useMemo(() => ({
    ...DefaultTheme,
    colors: {
      ...DefaultTheme.colors,
      background: activeTheme.backgroundPrimary,
    },
  }), [activeTheme.backgroundPrimary]);

  // the effect below runs once, so keep the latest locale reachable from it
  const localeRef = useRef(selectedLocale);
  localeRef.current = selectedLocale;

  useEffect(() => {
    // A .json file shared to / opened with the app (ACTION_SEND / ACTION_VIEW, see MainActivity).
    // Native stores the file in FileOpenerModule and emits a "ShareIntent" poke if JS is already up.
    // We pull the file here on mount (cold start) and on every poke (warm start). Pulling clears it,
    // so the same file is never imported twice.
    const handleShareIntent = async () => {
      const locale = localeRef.current;
      try {
        const pending = await NativeModules.FileOpenerModule?.getPendingShareIntent();
        if (!pending?.data) return;

        const fileContents = await readImportedJSON(pending.data, locale.fileSystem.errorReading);
        if (fileContents === null) return; // readImportedJSON already alerted

        const programData = JSON.parse(fileContents);
        if (typeof programData?.programName !== "string" || !Array.isArray(programData?.trainingProgram)) {
          alert(locale.fileSystem.invalidFileType);
          return;
        }

        const fileName = pending.fileName ?? decodeURIComponent(String(pending.data).split("/").pop() ?? "");
        await importJSON(fileName, fileContents, true, locale.fileSystem.errorWriting);
        alert(locale.fileSystem.importSuccess);
      } catch (error: any) {
        console.error("handleShareIntent failed", error);
        alert(`${locale.fileSystem.errorReading}\n${error?.message ?? error}`);
      }
    };

    const eventListener = DeviceEventEmitter.addListener("ShareIntent", handleShareIntent);
    handleShareIntent();

    return () => {
      eventListener.remove();
    }
  }, []);

  return (
    <>
      <StatusBar
        translucent={false}
        barStyle={activeTheme.statusBar}
        backgroundColor={activeTheme.backgroundSecondary}
      />
      <NavigationContainer theme={navigatorTheme}>
        <DrawerNavigator />
      </NavigationContainer>
    </>
  );
}

export default AppWrapper;
