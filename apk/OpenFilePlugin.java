package mg.arovy.veille;

import android.content.Intent;
import android.net.Uri;
import android.util.Base64;

import androidx.core.content.FileProvider;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;

/**
 * « Consulter un PDF » : ecrit le PDF dans le cache de l'application puis l'ouvre
 * avec le lecteur PDF installe sur le telephone (Google Drive PDF, Adobe, etc.).
 */
@CapacitorPlugin(name = "OpenFile")
public class OpenFilePlugin extends Plugin {

    @PluginMethod
    public void open(PluginCall call) {
        String data = call.getString("data");
        if (data == null) {
            call.reject("Contenu manquant");
            return;
        }
        String name = call.getString("name", "document.pdf");
        String mime = call.getString("mime", "application/pdf");
        try {
            String safe = name.replaceAll("[\\\\/:*?\"<>|]+", "_");
            if (safe.length() == 0) {
                safe = "document.pdf";
            }
            File dir = new File(getContext().getCacheDir(), "consult");
            if (!dir.exists()) {
                dir.mkdirs();
            }
            File[] old = dir.listFiles();
            if (old != null) {
                for (File f : old) {
                    f.delete();
                }
            }
            File out = new File(dir, safe);
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            FileOutputStream fos = new FileOutputStream(out);
            try {
                fos.write(bytes);
                fos.flush();
            } finally {
                fos.close();
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", out);
            Intent view = new Intent(Intent.ACTION_VIEW);
            view.setDataAndType(uri, mime);
            view.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            Intent chooser = Intent.createChooser(view, "Ouvrir le PDF avec");
            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(chooser);
            call.resolve();
        } catch (Exception e) {
            call.reject("Ouverture impossible : " + e.getMessage());
        }
    }
}
