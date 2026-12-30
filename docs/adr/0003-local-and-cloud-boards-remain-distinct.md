# Local boards and cloud boards remain distinct

Desktop offline work must not become cloud data by accident. We chose two distinct board types that share one editor model: a **Local board** exists only in a **Local vault** and never opens cloud sync; importing it to a workspace copies its content into a new **Cloud board**. Converting in place was rejected because login or network state would change the ownership and sync behavior of local work.
