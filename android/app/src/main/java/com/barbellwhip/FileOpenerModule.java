package com.barbellwhip;

import androidx.annotation.Nullable;
import androidx.core.content.FileProvider;
import android.content.Intent;
import android.net.Uri;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;

import java.io.File;

public class FileOpenerModule extends ReactContextBaseJavaModule {

  // File received through an ACTION_VIEW / ACTION_SEND intent (see MainActivity.handleIntent) that
  // JS has not consumed yet. Stored statically because on a cold start the intent arrives before the
  // React context (and the JS listener) exists. JS pulls it with getPendingShareIntent().
  private static volatile @Nullable WritableMap pendingShareIntent = null;

  static synchronized void setPendingShareIntent(String type, String data, @Nullable String fileName) {
    WritableMap params = Arguments.createMap();
    params.putString("type", type);
    params.putString("data", data);
    if (fileName != null) {
      params.putString("fileName", fileName);
    }
    pendingShareIntent = params;
  }

  public FileOpenerModule(ReactApplicationContext reactContext) {
    super(reactContext);
  }

  @Override
  public String getName() {
    return "FileOpenerModule";
  }

  @ReactMethod
  public void openFile(String filePath) {
    try {
      Uri uri = FileProvider.getUriForFile(getReactApplicationContext(), getReactApplicationContext().getPackageName() + ".provider", new File(filePath));
      Intent intent = new Intent(Intent.ACTION_VIEW);
      intent.setDataAndType(uri, "application/vnd.android.package-archive");
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

      getCurrentActivity().startActivity(intent);
    } catch (Exception e) {
      e.printStackTrace();
    }
  }

  // Returns the pending shared file ({ type, data, fileName }) or null, and clears it so the same
  // file is never imported twice (first consumer wins).
  @ReactMethod
  public void getPendingShareIntent(Promise promise) {
    WritableMap pending;
    synchronized (FileOpenerModule.class) {
      pending = pendingShareIntent;
      pendingShareIntent = null;
    }
    promise.resolve(pending);
  }
}
