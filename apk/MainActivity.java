package mg.arovy.veille;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PrintHtmlPlugin.class);
        registerPlugin(SaveFilePlugin.class);
        registerPlugin(OpenFilePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
